import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { LoyaltyEntity, BonusPersonEntity } from '@ets/service';

@Injectable({ scope: Scope.REQUEST })
export class CompanyHasLoyaltyDataLoader {
	private hasLoyaltyLoader: DataLoader<number, boolean>;

	constructor(private em: EntityManager) {
		this.hasLoyaltyLoader = new DataLoader<number, boolean>(
			async (companyIds: readonly number[]) => {
				if (!companyIds.length) return [];

				// Проверяем наличие включённой программы loyalty у компании
				const loyalties = await this.em.find(
					LoyaltyEntity,
					{
						company: { id: { $in: [...companyIds] } },
						enabled: true,
					},
					{ populate: ['company'], fields: ['id', 'company'] },
				);
				const companyIdsWithLoyalty = new Set<number>();
				for (const l of loyalties) {
					const cId = l.company?.id ?? (l.company as { id?: number })?.id;
					if (cId != null) companyIdsWithLoyalty.add(cId);
				}

				// Проверяем наличие bonus persons (ozon) у компании
				const ozonCompanyIds = await this.em
					.createQueryBuilder(BonusPersonEntity, 'bp')
					.select([raw('c.id as company_id')])
					.innerJoin('bp.contactPerson', 'cp')
					.innerJoin('cp.clientContact', 'cc')
					.innerJoin('cc.client', 'cl')
					.innerJoin('cl.company', 'c')
					.where({ 'c.id': { $in: [...companyIds] } })
					.groupBy(['c.id'])
					.execute<{ company_id: number }[]>();

				const ozonSet = new Set(ozonCompanyIds.map(r => r.company_id));

				return companyIds.map(
					companyId => companyIdsWithLoyalty.has(companyId) || ozonSet.has(companyId),
				);
			},
		);
	}

	hasLoyalty() {
		return this.hasLoyaltyLoader;
	}
}
