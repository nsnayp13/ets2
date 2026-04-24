import { RefundRequestId } from './refund-request-id.type';

export const REFUND_REQUEST_DRAFT_STATUS_ID = 1;
export const REFUND_REQUEST_SUBMITTED_STATUS_ID = 2;
export const REFUND_REQUEST_CANCELLED_STATUS_ID = 3;
export const REFUND_REQUEST_BACKOFFICE_HIDDEN_STATUS_IDS = [
	REFUND_REQUEST_DRAFT_STATUS_ID,
] as const;
export const REFUND_REQUEST_CLOSED_STATUS_IDS = [
	REFUND_REQUEST_CANCELLED_STATUS_ID,
	5,
	6,
	7,
] as const;
export const REFUND_REQUEST_ONE_C_CREATE_STATUS_IDS = [6, 7, 8] as const;

export type RefundRequestPeriodType = [Date, Date];

export type RefundRequestCreateLifecycleType = 'draft' | 'submitted';

export type RefundRequestCreateOptionsType = {
	lifecycle?: RefundRequestCreateLifecycleType;
	runPostSubmitSideEffects?: boolean;
};

function normalizeRefundRequestStatusId(statusId?: number | null): number | null {
	if (statusId == null) {
		return null;
	}

	const normalized = Number(statusId);
	return Number.isFinite(normalized) ? normalized : null;
}

export function isRefundRequestDraftStatusId(statusId?: number | null): boolean {
	return normalizeRefundRequestStatusId(statusId) === REFUND_REQUEST_DRAFT_STATUS_ID;
}

export function isRefundRequestSubmittedStatusId(statusId?: number | null): boolean {
	return normalizeRefundRequestStatusId(statusId) === REFUND_REQUEST_SUBMITTED_STATUS_ID;
}

export function shouldHideRefundRequestFromBackoffice(statusId?: number | null): boolean {
	const normalizedStatusId = normalizeRefundRequestStatusId(statusId);
	return (
		normalizedStatusId != null &&
		REFUND_REQUEST_BACKOFFICE_HIDDEN_STATUS_IDS.includes(
			normalizedStatusId as (typeof REFUND_REQUEST_BACKOFFICE_HIDDEN_STATUS_IDS)[number],
		)
	);
}

export function resolveRefundRequestCreateStatusId(
	lifecycle: RefundRequestCreateLifecycleType = 'submitted',
): number {
	return lifecycle === 'draft'
		? REFUND_REQUEST_DRAFT_STATUS_ID
		: REFUND_REQUEST_SUBMITTED_STATUS_ID;
}

export function shouldRunRefundRequestPostSubmitSideEffects(
	options: RefundRequestCreateOptionsType = {},
): boolean {
	if (typeof options.runPostSubmitSideEffects === 'boolean') {
		return options.runPostSubmitSideEffects;
	}

	return resolveRefundRequestCreateStatusId(options.lifecycle) === REFUND_REQUEST_SUBMITTED_STATUS_ID;
}

export type RefundRequestFilterType = {
	ids?: RefundRequestId[];
	uuid?: string;
	isMy?: boolean;
	customerIds?: number[];
	contractorIds?: number[];
	statusIds?: number[];
	reasonIds?: number[];
	dateCreate?: RefundRequestPeriodType;
	documentDate?: RefundRequestPeriodType;
	excludeStatusIds?: number[];
	bitrixDealId?: string;
};

export type RefundRequestCreateProductType = {
	article?: string | null;
	/** Ref_Key номенклатуры 1С — для привязки к `product_1c`, если артикул в каталоге ETS отличается от строки УПД. */
	nomenclatureCode?: string | null;
	/** Сопоставление с каталогом ETS (из формы после findUpdDocument). */
	productId?: number | null;
	brandId?: number | null;
	name?: string | null;
	qtyPurchased?: number | null;
	qtyReturn: number;
	price?: number | null;
	gtd?: string | null;
};

export type RefundRequestQualitySubtypeType = 'before_installation' | 'after_installation';

export type RefundRequestCreateType = {
	contractorCode1c?: string | null;
	/** PK `ordr.realization`; колонка `refund_request.realization_id`. */
	realizationId?: number | null;
	contactFullName?: string | null;
	contactFullNameRp?: string | null;
	contactPosition?: string | null;
	contactPositionRp?: string | null;
	documentNumber: string;
	documentDate: string | number;
	reasonId: number;
	qualitySubtype?: RefundRequestQualitySubtypeType | null;
	/** `prdt.brand.id` — обязателен для причины «Качество». */
	brandId?: number | null;
	products: RefundRequestCreateProductType[];
	recentRequestIds?: RefundRequestId[] | null;
};
