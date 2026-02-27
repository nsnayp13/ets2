import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { RefundRequestChatMessageEntity } from './refund-request-chat-message.entity';

/**
 * @deprecated Используйте fileIds в RefundRequestChatMessageEntity.
 * Таблица оставлена для совместимости с legacy данными из siteapi.
 */
@Entity({ schema: 'public', tableName: 'refund_request_chat_message_attachments' })
export class RefundRequestChatMessageAttachmentEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({
		entity: () => RefundRequestChatMessageEntity,
		nullable: false,
		fieldName: 'refund_request_message_id',
	})
	message!: RefundRequestChatMessageEntity;

	@Property({ length: 255, nullable: false })
	filename!: string;

	@Property({ length: 500, nullable: false })
	filepath!: string;
}
