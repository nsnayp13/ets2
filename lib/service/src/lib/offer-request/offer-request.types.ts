/**
 * Типы для OfferRequest (без GraphQL декораторов)
 * Используются для type-safety между слоями
 */

export enum OfferRequestStatus {
	DRAFT = 'draft',
	ACTIVE = 'active',
	COMPLETED = 'completed',
	CANCELLED = 'cancelled',
}

export enum MessageRole {
	USER = 'user',
	ASSISTANT = 'assistant',
}

export enum AttachmentType {
	NONE = 'none',
	IMAGE = 'image',
	AUDIO = 'audio',
}

export type CreateOfferRequestType = {
	title?: string;
	accountId: number;
	userId: number;
};

export type UpdateOfferRequestType = {
	title?: string;
	status?: OfferRequestStatus;
};

export type OfferRequestFilterType = {
	id?: number;
	accountId?: number;
	status?: OfferRequestStatus;
	basketId?: number;
};

export type CreateOfferRequestItemType = {
	offerRequestId: number;
	productId: number;
	hitId: number;
	quantity: number;
	order?: number;
};

export type UpdateOfferRequestItemType = {
	quantity?: number;
	order?: number;
};

export type OfferRequestItemFilterType = {
	id?: number;
	offerRequestId?: number;
	productId?: number;
	hitId?: number;
};

export type CreateOfferRequestMessageType = {
	offerRequestId: number;
	role: MessageRole;
	content: string;
	attachmentType?: AttachmentType;
	attachmentUrl?: string;
};

export type OfferRequestMessageFilterType = {
	id?: number;
	offerRequestId?: number;
	role?: MessageRole;
	attachmentType?: AttachmentType;
};
