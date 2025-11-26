import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, EntityName, EventSubscriber, FlushEventArgs } from '@mikro-orm/core';
import { ClientEntity, ClientHistoryService } from '@ets/service';
import { RequestContextService } from '../context/request-context.service';

/**
 * Упрощенный Event Subscriber для отслеживания изменения поля responsible у ClientEntity
 *
 * @description Отслеживает изменения поля responsible и создает запись в истории
 * при изменении ответственного. Упрощенная версия без лишнего логирования.
 */
@Injectable()
export class ClientResponsibleSubscriber implements EventSubscriber<ClientEntity> {
	private readonly logger = new Logger(ClientResponsibleSubscriber.name);

	constructor(
		private readonly em: EntityManager,
		private readonly clientHistoryService: ClientHistoryService,
		private readonly requestContextService: RequestContextService,
	) {
		this.em.getEventManager().registerSubscriber(this);
	}

	getSubscribedEntities(): EntityName<ClientEntity>[] {
		return [ClientEntity];
	}

	async onFlush(args: FlushEventArgs): Promise<void> {
		const changeSets = args.uow.getChangeSets();

		for (const changeSet of changeSets) {
			if (changeSet.type !== 'update' || !(changeSet.entity instanceof ClientEntity)) {
				continue;
			}

			const entity = changeSet.entity as ClientEntity;
			const original = changeSet.originalEntity as ClientEntity | undefined;

			const oldResponsibleId = original?.responsible?.id;
			const newResponsibleId = entity.responsible?.id;

			if (oldResponsibleId !== newResponsibleId && newResponsibleId && entity.responsible) {
				this.logger.log(
					`Detected responsible change for Client #${entity.id}: ${oldResponsibleId} -> ${newResponsibleId}`,
				);

				const user = this.requestContextService.getUser();

				// 1. Вызываем сервис c flush = false и текущим EM
				// Сервис создаст сущность и сделает em.persist(history)
				const history = await this.clientHistoryService.createHistory(
					entity,
					user,
					entity.responsible,
					null,
					false, // <--- ВАЖНО: Не фламить!
					args.em, // <--- ВАЖНО: Тот же EM, что в транзакции
				);

				args.uow.computeChangeSet(history);
			}
		}
	}
}
