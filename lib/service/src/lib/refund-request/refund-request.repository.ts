import { EntityRepository } from '@mikro-orm/postgresql';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestFilterType } from './refund-request.types';

export class RefundRequestRepository extends EntityRepository<RefundRequestEntity> {
	async filter(filter: RefundRequestFilterType): Promise<RefundRequestEntity[]> {
		const qb = this.createQueryBuilder('refundRequest');

		if (filter.ids?.length) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.uuid?.trim()) {
			qb.andWhere({ uuid: filter.uuid.trim() });
		}

		if (filter.customerIds?.length) {
			qb.andWhere({ customer: { id: { $in: filter.customerIds } } });
		}

		if (filter.contractorIds?.length) {
			qb.andWhere({ contractor: { id: { $in: filter.contractorIds } } });
		}

		if (filter.statusIds?.length) {
			qb.andWhere({ status: { id: { $in: filter.statusIds } } });
		}

		if (filter.reasonIds?.length) {
			qb.andWhere({ reason: { id: { $in: filter.reasonIds } } });
		}

		if (filter.excludeStatusIds?.length) {
			qb.andWhere({ status: { id: { $nin: filter.excludeStatusIds } } });
		}

		if (filter.dateCreate?.length === 2) {
			const [from, to] = filter.dateCreate;
			if (from && to) {
				qb.andWhere({ dateCreate: { $gte: from, $lte: to } });
			} else if (from) {
				qb.andWhere({ dateCreate: { $gte: from } });
			} else if (to) {
				qb.andWhere({ dateCreate: { $lte: to } });
			}
		}

		if (filter.documentDate?.length === 2) {
			const [from, to] = filter.documentDate;
			if (from && to) {
				qb.andWhere({ documentDate: { $gte: from, $lte: to } });
			} else if (from) {
				qb.andWhere({ documentDate: { $gte: from } });
			} else if (to) {
				qb.andWhere({ documentDate: { $lte: to } });
			}
		}

		if (filter.bitrixDealId?.trim()) {
			qb.andWhere(`refundRequest.bitrix->>'dealId' = ?`, [filter.bitrixDealId.trim()]);
		}

		qb.orderBy({ dateCreate: 'desc', id: 'desc' });

		const list = await qb.getResultList();
		/* QueryBuilder без populate не всегда отдаёт ManyToOne как Reference с id — FK в маппере/realizationId терялся. */
		if (list.length) {
			await this.em.populate(list, ['realization']);
		}
		return list;
	}
}
