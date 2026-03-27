import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { RefundRequestProductsEntity, RefundRequestService } from '@ets/service';

type RefundRequestProductsAggregate = {
	qty: number;
	sumTotal: number;
};

@Injectable({ scope: Scope.REQUEST })
export class RefundRequestProductsDataLoader {
	private readonly productsLoader: DataLoader<number, RefundRequestProductsEntity[]>;
	private readonly aggregateLoader: DataLoader<number, RefundRequestProductsAggregate>;

	constructor(private readonly refundRequestService: RefundRequestService) {
		this.productsLoader = new DataLoader<number, RefundRequestProductsEntity[]>(
			async refundRequestIds => {
				const ids = [...new Set(refundRequestIds.map(Number).filter(Number.isFinite))];
				if (!ids.length) {
					return refundRequestIds.map(() => []);
				}

				const rows = await this.refundRequestService.getProductsByRefundRequestIds(ids);
				const rowsByRefundRequestId = new Map<number, RefundRequestProductsEntity[]>();

				for (const id of ids) {
					rowsByRefundRequestId.set(id, []);
				}

				for (const row of rows) {
					const refundRequestId = Number(row.refundRequestId);
					const list = rowsByRefundRequestId.get(refundRequestId) ?? [];
					list.push(row);
					rowsByRefundRequestId.set(refundRequestId, list);
				}

				return refundRequestIds.map(id => rowsByRefundRequestId.get(Number(id)) ?? []);
			},
		);

		this.aggregateLoader = new DataLoader<number, RefundRequestProductsAggregate>(
			async refundRequestIds => {
				const ids = [...new Set(refundRequestIds.map(Number).filter(Number.isFinite))];
				if (!ids.length) {
					return refundRequestIds.map(() => ({ qty: 0, sumTotal: 0 }));
				}

				const rows = await this.refundRequestService.getProductsByRefundRequestIds(ids);
				const aggregateByRefundRequestId = new Map<number, RefundRequestProductsAggregate>();

				for (const id of ids) {
					aggregateByRefundRequestId.set(id, { qty: 0, sumTotal: 0 });
				}

				for (const row of rows) {
					const refundRequestId = Number(row.refundRequestId);
					const aggregate = aggregateByRefundRequestId.get(refundRequestId) ?? {
						qty: 0,
						sumTotal: 0,
					};
					aggregate.qty += row.qty ?? 0;
					aggregate.sumTotal += (row.qty ?? 0) * (row.priceFromDocument ?? 0);
					aggregateByRefundRequestId.set(refundRequestId, aggregate);
				}

				return refundRequestIds.map(
					id => aggregateByRefundRequestId.get(Number(id)) ?? { qty: 0, sumTotal: 0 },
				);
			},
		);
	}

	productsByRefundRequest() {
		return this.productsLoader;
	}

	aggregateByRefundRequest() {
		return this.aggregateLoader;
	}
}
