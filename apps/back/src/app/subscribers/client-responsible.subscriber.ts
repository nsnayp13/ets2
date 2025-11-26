import { Injectable, Logger } from '@nestjs/common';
import {
	EntityManager,
	EntityName,
	EventSubscriber,
	EventArgs,
	ChangeSet,
	FlushEventArgs,
} from '@mikro-orm/core';
import { ClientEntity, UserEntity, ClientHistoryEntity } from '@ets/service';
import { RequestContextService } from '../context/request-context.service';

/**
 * Event Subscriber для отслеживания изменения поля responsible у ClientEntity
 *
 * @description Отслеживает изменения поля responsible и создает запись в истории
 * при изменении ответственного. Использует RequestContextService для получения
 * пользователя из контекста запроса.
 */
@Injectable()
export class ClientResponsibleSubscriber implements EventSubscriber<ClientEntity> {
	readonly logger = new Logger(ClientResponsibleSubscriber.name);

	private pendingHistoryEntries: Array<{
		clientId: number;
		oldResponsibleId: number | undefined;
		newResponsibleId: number;
	}> = [];

	constructor(
		private readonly em: EntityManager,
		private readonly requestContextService: RequestContextService,
	) {
		// Регистрируем subscriber при создании инстанса
		this.em.getEventManager().registerSubscriber(this);
		this.logger.log('ClientResponsibleSubscriber constructor: registered');
	}

	getSubscribedEntities(): EntityName<ClientEntity>[] {
		return [ClientEntity];
	}

	/**
	 * Обработчик события onFlush - вызывается перед flush
	 *
	 * @description Сохраняем информацию об изменениях responsible для последующего создания истории.
	 */
	async onFlush(args: FlushEventArgs): Promise<void> {
		this.logger.debug('onFlush called');
		this.pendingHistoryEntries = [];

		const changeSets = args.uow.getChangeSets();
		this.logger.debug(`onFlush: total changeSets = ${changeSets.length}`);

		const clientChangeSets = changeSets.filter(
			cs => cs.entity instanceof ClientEntity,
		) as ChangeSet<ClientEntity>[];

		for (const changeSet of clientChangeSets) {
			if (changeSet.type !== 'update') {
				continue;
			}

			const entity = changeSet.entity as ClientEntity;
			const payload = changeSet.payload || {};
			const originalEntity = changeSet.originalEntity as ClientEntity | undefined;

			// Проверяем, изменилось ли поле responsible
			const responsibleChangedInPayload =
				'responsible' in payload || 'responsible_id' in payload;

			if (!responsibleChangedInPayload) {
				continue;
			}

			const oldResponsibleId = originalEntity?.responsible?.id;
			const newResponsibleId = entity.responsible?.id;

			if (oldResponsibleId !== newResponsibleId && newResponsibleId) {
				this.logger.log(
					`onFlush: responsible changed for ClientEntity id=${entity.id}, oldResponsibleId=${oldResponsibleId}, newResponsibleId=${newResponsibleId}`,
				);

				this.pendingHistoryEntries.push({
					clientId: entity.id,
					oldResponsibleId,
					newResponsibleId,
				});
			}
		}
	}

	/**
	 * Обработчик события afterFlush - вызывается после успешного flush
	 *
	 * @description Создает записи в истории для всех изменений responsible, обнаруженных в onFlush.
	 * Использует отложенное выполнение через setImmediate для создания отдельной транзакции.
	 */
	async afterFlush(): Promise<void> {
		if (this.pendingHistoryEntries.length === 0) {
			return;
		}

		this.logger.debug(
			`afterFlush: processing ${this.pendingHistoryEntries.length} history entries`,
		);

		const user = this.requestContextService.getUser();
		const entries = [...this.pendingHistoryEntries]; // Копируем массив

		// Очищаем сразу после копирования
		this.pendingHistoryEntries = [];

		// Используем setImmediate для отложенного выполнения в отдельной транзакции
		setImmediate(async () => {
			// Создаем новый EntityManager через fork для отдельной транзакции
			const em = this.em.fork();

			for (const entry of entries) {
				try {
					// Загружаем клиента и нового ответственного
					const client = await em.findOne(ClientEntity, entry.clientId, {
						populate: ['responsible'],
					});

					if (
						!client ||
						!client.responsible ||
						client.responsible.id !== entry.newResponsibleId
					) {
						this.logger.warn(
							`Client or responsible not found for clientId=${entry.clientId}, newResponsibleId=${entry.newResponsibleId}`,
						);
						continue;
					}

					// Загружаем пользователя из контекста в новом EntityManager
					let userEntity: UserEntity | null = null;
					if (user) {
						userEntity = await em.findOne(UserEntity, user.id);
					}

					// Создаем запись в истории в отдельной транзакции
					const history = em.create(ClientHistoryEntity, {
						client,
						user: userEntity || null,
						responsible: client.responsible,
						comment: null,
					});

					em.persist(history);
					await em.flush();

					this.logger.log(
						`History entry created successfully for clientId=${entry.clientId}, oldResponsibleId=${entry.oldResponsibleId}, newResponsibleId=${entry.newResponsibleId}`,
					);
				} catch (error) {
					this.logger.error(
						`Error creating history entry for clientId=${entry.clientId}: ${error.message}`,
						error.stack,
					);
				}
			}
		});
	}

	/**
	 * Обработчик события afterUpdate - вызывается после обновления сущности
	 *
	 * @description Оставлен для логирования, но создание истории перенесено в afterFlush.
	 */
	async afterUpdate(args: EventArgs<ClientEntity>): Promise<void> {
		// Логирование для отладки, но создание истории перенесено в afterFlush
		const entity = args.entity;
		const changeSet = args.changeSet;

		if (changeSet && changeSet.type === 'update') {
			const payload = changeSet.payload || {};
			if ('responsible' in payload || 'responsible_id' in payload) {
				this.logger.debug(
					`afterUpdate: ClientEntity id=${entity.id} updated, history will be created in afterFlush`,
				);
			}
		}
	}
}
