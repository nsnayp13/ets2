import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import {
	GET_REFUND_BRAND_RESPONSIBLES,
	CREATE_REFUND_BRAND_RESPONSIBLE,
	UPDATE_REFUND_BRAND_RESPONSIBLE,
	DELETE_REFUND_BRAND_RESPONSIBLE,
} from './refund-brand-responsibles-page.graphql';
import {
	RefundBrandResponsibleCreateInput,
	RefundBrandResponsibleOutput,
	RefundBrandResponsibleUpdateInput,
} from '@common/back-gql/graphql';

export type RefundBrandResponsible = RefundBrandResponsibleOutput;
export type CreateRefundBrandResponsibleInput = RefundBrandResponsibleCreateInput;
export type UpdateRefundBrandResponsibleInput = RefundBrandResponsibleUpdateInput;

/**
 * Фасад GraphQL: настройки возврата по качеству (бренд — ответственный — документы).
 */
@Injectable({
	providedIn: 'root',
})
export class RefundBrandResponsiblesPageFacade {
	private readonly apollo = inject(Apollo);

	getRefundBrandResponsibles(): Observable<RefundBrandResponsible[]> {
		return this.apollo
			.watchQuery<{ refundBrandResponsibles: RefundBrandResponsible[] }>({
				query: GET_REFUND_BRAND_RESPONSIBLES,
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data?.refundBrandResponsibles ?? []));
	}

	createRefundBrandResponsible(
		input: CreateRefundBrandResponsibleInput,
	): Observable<RefundBrandResponsible> {
		return this.apollo
			.mutate<{ createRefundBrandResponsible: RefundBrandResponsible }>({
				mutation: CREATE_REFUND_BRAND_RESPONSIBLE,
				variables: { input },
			})
			.pipe(
				map(result => {
					const data = result.data;
					if (!data) throw new Error('createRefundBrandResponsible: no data');
					return data.createRefundBrandResponsible;
				}),
			);
	}

	updateRefundBrandResponsible(
		input: UpdateRefundBrandResponsibleInput,
	): Observable<RefundBrandResponsible> {
		return this.apollo
			.mutate<{ updateRefundBrandResponsible: RefundBrandResponsible }>({
				mutation: UPDATE_REFUND_BRAND_RESPONSIBLE,
				variables: { input },
			})
			.pipe(
				map(result => {
					const data = result.data;
					if (!data) throw new Error('updateRefundBrandResponsible: no data');
					return data.updateRefundBrandResponsible;
				}),
			);
	}

	deleteRefundBrandResponsible(id: number): Observable<boolean> {
		return this.apollo
			.mutate<{ deleteRefundBrandResponsible: boolean }>({
				mutation: DELETE_REFUND_BRAND_RESPONSIBLE,
				variables: { id },
			})
			.pipe(
				map(result => {
					const data = result.data;
					if (!data) throw new Error('deleteRefundBrandResponsible: no data');
					return data.deleteRefundBrandResponsible;
				}),
			);
	}
}
