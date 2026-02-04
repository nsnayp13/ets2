import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientHistoryRepository, ClientEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Client Responsible Assigned Date DataLoader - DataLoader для получения даты назначения ответственного для каждого client
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждого клиента, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 * - Находит первую запись в ClientHistoryEntity где responsible_id совпадает с текущим responsibleId клиента
 */
@Injectable({ scope: Scope.REQUEST })
export class ClientResponsibleAssignedDateDataLoader {
	private responsibleAssignedDateLoader: DataLoader<number, Date | null>;

	constructor(
		private em: EntityManager,
		private clientHistoryRepository: ClientHistoryRepository,
	) {
		// Загрузка даты назначения ответственного для каждого client
		this.responsibleAssignedDateLoader = new DataLoader<number, Date | null>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Загружаем клиентов для получения их responsibleId
				const clients = await this.em.find(ClientEntity, {
					id: { $in: [...clientIds] },
				});

				// Популируем связи для получения responsibleId
				if (clients.length > 0) {
					await this.em.populate(clients, ['responsible']);
				}

				// Создаем Map: clientId -> responsibleId
				const clientToResponsibleMap = new Map<number, number | null>();
				for (const client of clients) {
					clientToResponsibleMap.set(client.id, client.responsible?.id || null);
				}

				// Загружаем все записи истории для этих клиентов
				const histories = await this.clientHistoryRepository.filter({
					clientIds: [...clientIds],
				});

				// Популируем связи для получения clientId и responsibleId
				if (histories.length > 0) {
					await this.em.populate(histories, ['client', 'responsible']);
				}

				// Находим первую дату назначения ответственного для каждого клиента
				const dateMap = new Map<number, Date | null>();

				for (const clientId of clientIds) {
					const currentResponsibleId = clientToResponsibleMap.get(clientId);
					if (!currentResponsibleId) {
						dateMap.set(clientId, null);
						continue;
					}

					// Находим первую запись истории где responsible_id совпадает с текущим responsibleId
					let firstDate: Date | null = null;
					for (const history of histories) {
						const historyClientId = history.client?.id;
						const historyResponsibleId = history.responsible?.id;

						if (
							historyClientId === clientId &&
							historyResponsibleId === currentResponsibleId &&
							history.dateCreate
						) {
							if (!firstDate || history.dateCreate < firstDate) {
								firstDate = history.dateCreate;
							}
						}
					}

					dateMap.set(clientId, firstDate);
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => dateMap.get(clientId) || null);
			},
		);
	}

	/**
	 * Получение DataLoader для даты назначения ответственного
	 *
	 * @returns DataLoader для загрузки даты назначения ответственного для каждого client
	 */
	responsibleAssignedDate() {
		return this.responsibleAssignedDateLoader;
	}
}
