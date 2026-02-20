import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import {
	GET_REFUND_BRAND_RESPONSIBLES,
	CREATE_REFUND_BRAND_RESPONSIBLE,
	UPDATE_REFUND_BRAND_RESPONSIBLE,
	DELETE_REFUND_BRAND_RESPONSIBLE,
	GET_REFUND_DOCUMENTS,
	DELETE_REFUND_DOCUMENT,
} from './refund-brand-responsibles-page.graphql';
import {
	RefundBrandResponsibleCreateInput,
	RefundBrandResponsibleOutput,
	RefundBrandResponsibleUpdateInput,
	RefundDocumentOutput,
} from '@common/back-gql/graphql';

// Алиасы для совместимости с компонентом
export type RefundBrandResponsible = RefundBrandResponsibleOutput;
export type RefundDocument = RefundDocumentOutput;
export type CreateRefundBrandResponsibleInput = RefundBrandResponsibleCreateInput;
export type UpdateRefundBrandResponsibleInput = RefundBrandResponsibleUpdateInput;

/**
 * Фасад для GraphQL запросов страницы ответственных за возвраты по брендам
 * Обеспечивает слабую связанность между компонентом и GraphQL
 */
@Injectable({
	providedIn: 'root',
})
export class RefundBrandResponsiblesPageFacade {
	private readonly apollo = inject(Apollo);

	/**
	 * Получить список всех привязок
	 */
	getRefundBrandResponsibles(): Observable<RefundBrandResponsible[]> {
		return this.apollo
			.watchQuery<{ refundBrandResponsibles: RefundBrandResponsible[] }>({
				query: GET_REFUND_BRAND_RESPONSIBLES,
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data?.refundBrandResponsibles ?? []));
	}

	/**
	 * Получить список документов
	 */
	getRefundDocuments(refundBrandResponsibleId?: number | null): Observable<RefundDocument[]> {
		return this.apollo
			.query<{ refundDocuments: RefundDocument[] }>({
				query: GET_REFUND_DOCUMENTS,
				variables: { refundBrandResponsibleId: refundBrandResponsibleId ?? null },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data?.refundDocuments ?? []));
	}

	/**
	 * Создать привязку
	 */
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

	/**
	 * Обновить привязку
	 */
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

	/**
	 * Удалить привязку
	 */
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

	/**
	 * Удалить документ
	 */
	deleteRefundDocument(id: number): Observable<boolean> {
		return this.apollo
			.mutate<{ deleteRefundDocument: boolean }>({
				mutation: DELETE_REFUND_DOCUMENT,
				variables: { id },
			})
			.pipe(
				map(result => {
					const data = result.data;
					if (!data) throw new Error('deleteRefundDocument: no data');
					return data.deleteRefundDocument;
				}),
			);
	}
}
