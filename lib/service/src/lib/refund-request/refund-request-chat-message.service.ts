import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import {
	RefundRequestChatMessageEntity,
	RefundChatUserType,
} from './refund-request-chat-message.entity';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestId } from './refund-request-id.type';

@Injectable()
export class RefundRequestChatMessageService {
	constructor(private readonly em: EntityManager) {}

	async getMessages(refundRequestId: RefundRequestId) {
		return this.em.find(
			RefundRequestChatMessageEntity,
			{ refundRequest: { id: refundRequestId } },
			{
				populate: ['attachments'],
				orderBy: { dateCreate: 'asc' },
			},
		);
	}

	async sendMessage(params: {
		refundRequestId: RefundRequestId;
		text: string;
		userType: RefundChatUserType;
		userId: number;
		fileIds?: number[] | null;
	}) {
		const refundRequest = this.em.getReference(
			RefundRequestEntity,
			params.refundRequestId as unknown as string,
		);
		const message = this.em.create(RefundRequestChatMessageEntity, {
			refundRequest,
			text: params.text,
			userType: params.userType,
			userId: params.userId,
			isRead: false,
			dateCreate: new Date(),
			fileIds: params.fileIds?.length ? params.fileIds : null,
		});
		await this.em.persistAndFlush(message);
		return message;
	}

	async markAsRead(refundRequestId: RefundRequestId, readerUserType: RefundChatUserType) {
		const oppositeType: RefundChatUserType = readerUserType === 'customer' ? 'manager' : 'customer';
		const unread = await this.em.find(RefundRequestChatMessageEntity, {
			refundRequest: { id: refundRequestId },
			userType: oppositeType,
			isRead: false,
		});
		for (const msg of unread) {
			msg.isRead = true;
		}
		if (unread.length > 0) {
			await this.em.flush();
		}
	}
}
