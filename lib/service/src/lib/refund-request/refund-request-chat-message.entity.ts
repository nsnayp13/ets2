import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestChatMessageAttachmentEntity } from './refund-request-chat-message-attachment.entity';

export type RefundChatUserType = 'customer' | 'manager';

@Entity({ schema: 'public', tableName: 'refund_request_chat_messages' })
export class RefundRequestChatMessageEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => RefundRequestEntity, nullable: false, fieldName: 'refund_request_id' })
	refundRequest!: RefundRequestEntity;

	@Property({ columnType: 'text', nullable: false })
	text!: string;

	@Property({
		columnType: 'text',
		nullable: false,
		fieldName: 'user_type',
	})
	userType!: RefundChatUserType;

	@Property({ columnType: 'int4', nullable: false, fieldName: 'user_id' })
	userId!: number;

	@Property({ columnType: 'boolean', nullable: false, default: false, fieldName: 'read' })
	isRead!: boolean;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_create',
	})
	dateCreate!: Date;

	/** Идентификаторы FileEntity (POST /files/upload, folder=refund_site_files; NAS: uploads/refund/attachments/) */
	@Property({ type: 'integer[]', nullable: true, default: null, fieldName: 'file_ids' })
	fileIds: number[] | null = null;

	/** ID сообщения в Bitrix Open Lines для дедупликации входящих */
	@Property({ columnType: 'text', nullable: true, fieldName: 'bitrix_message_id' })
	bitrixMessageId?: string | null;

	/**
	 * @deprecated Используйте fileIds (FileEntity). Поле оставлено для совместимости.
	 */
	@OneToMany(
		() => RefundRequestChatMessageAttachmentEntity,
		(a: RefundRequestChatMessageAttachmentEntity) => a.message,
	)
	attachments = new Collection<RefundRequestChatMessageAttachmentEntity>(this);
}
