import { RefundRequestId } from './refund-request-id.type';

export type RefundRequestPeriodType = [Date, Date];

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
	returnLetterFileId: string;
	otherAttachmentIds?: string[] | null;
	recentRequestIds?: RefundRequestId[] | null;
};
