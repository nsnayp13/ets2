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
	name?: string | null;
	qtyPurchased?: number | null;
	qtyReturn: number;
	price?: number | null;
	brand?: string | null;
	gtd?: string | null;
};

export type RefundRequestQualitySubtypeType = 'before_installation' | 'after_installation';

export type RefundRequestCreateType = {
	contractorCode1c?: string | null;
	contactFullName?: string | null;
	contactFullNameRp?: string | null;
	contactPosition?: string | null;
	contactPositionRp?: string | null;
	documentNumber: string;
	documentDate: string | number;
	reasonId: number;
	qualitySubtype?: RefundRequestQualitySubtypeType | null;
	brandCode?: string | null;
	products: RefundRequestCreateProductType[];
	returnLetterFileId: string;
	otherAttachmentIds?: string[] | null;
	recentRequestIds?: RefundRequestId[] | null;
};
