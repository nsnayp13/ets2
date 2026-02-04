import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { ClientTypeServiceEntity, TypeServiceEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable({ scope: Scope.REQUEST })
export class ClientTypeServiceDataLoader {
	private typeServiceByClientLoader: DataLoader<number, TypeServiceEntity[]>;

	constructor(private em: EntityManager) {
		this.typeServiceByClientLoader = new DataLoader<number, TypeServiceEntity[]>(
			async (clientIds: readonly number[]) => {
				if (!clientIds.length) return [];

				// Загружаем ClientTypeServiceEntity по clientIds
				const clientTypeServices = await this.em.find(ClientTypeServiceEntity, {
					client: { id: { $in: [...clientIds] } },
				});

				// Популируем связи
				if (clientTypeServices.length > 0) {
					await this.em.populate(clientTypeServices, ['client', 'typeService']);
				}

				// Создаем Map: clientId -> TypeServiceEntity[]
				const map = new Map<number, TypeServiceEntity[]>();
				for (const clientTypeService of clientTypeServices) {
					const clientId = clientTypeService.client?.id;
					const typeService = clientTypeService.typeService;
					if (clientId && typeService) {
						const services = map.get(clientId);
						if (services) {
							services.push(typeService);
						} else {
							map.set(clientId, [typeService]);
						}
					}
				}

				// Возвращаем результаты в том же порядке, что и входные ключи
				return clientIds.map(clientId => map.get(clientId) || []);
			},
		);
	}

	typeServicesByClient() {
		return this.typeServiceByClientLoader;
	}
}
