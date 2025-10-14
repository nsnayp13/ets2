import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { PartnerEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

@Injectable()
export class PartnerDataLoader {
	private partnerLoader: DataLoader<number, PartnerEntity | null>;

	constructor(private em: EntityManager) {
		this.partnerLoader = new DataLoader<number, PartnerEntity | null>(
			async (partnerIds: readonly number[]) => {
				const partners = await this.em.find(PartnerEntity, {
					id: { $in: [...partnerIds] },
				});

				const partnerMap = new Map(partners.map(partner => [partner.id, partner]));

				return partnerIds.map(id => partnerMap.get(id) || null);
			},
		);
	}

	partner() {
		return this.partnerLoader;
	}
}
