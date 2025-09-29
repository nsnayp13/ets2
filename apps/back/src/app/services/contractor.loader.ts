import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { ClientContractorEntity } from '@ets/service';
import { ContractorOutput } from '../api/clients/model/client-output.model';

@Injectable()
export class ContractorLoader {
	private readonly loader: DataLoader<number, ContractorOutput[]>;

	constructor(private readonly em: EntityManager) {
		this.loader = new DataLoader<number, ContractorOutput[]>(async clientIds => {
			// Загружаем связки ClientContractorEntity с контрагентами
			const clientContractors = await this.em.find(
				ClientContractorEntity,
				{
					client: { id: { $in: clientIds as number[] } },
				},
				{
					populate: ['client', 'contractor'],
				},
			);

			// Собираем по клиентам
			const map = new Map<number, ContractorOutput[]>();
			(clientIds as number[]).forEach(id => map.set(id, []));

			for (const clientContractor of clientContractors) {
				const clientId = clientContractor.client.id;
				const contractor = clientContractor.contractor;
				// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
				const list = map.get(clientId)!;
				list.push({
					id: contractor.id,
					inn: contractor.inn,
					title: (contractor as any).title, // Поле может быть закомментировано в сущности
				});
			}

			return (clientIds as number[]).map(id => map.get(id) || []);
		});
	}

	load(clientId: number) {
		return this.loader.load(clientId);
	}

	loadMany(clientIds: number[]) {
		return this.loader.loadMany(clientIds);
	}
}
