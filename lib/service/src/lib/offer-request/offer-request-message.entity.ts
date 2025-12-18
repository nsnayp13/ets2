import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { OfferRequestEntity } from './offer-request.entity';
import { OfferRequestMessageRepository } from './offer-request-message.repository';
import { MessageRole, AttachmentType } from './offer-request.types';

@Entity({
	schema: 'public',
	tableName: 'offer_request_message',
	repository: () => OfferRequestMessageRepository,
})
export class OfferRequestMessageEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({
		entity: () => OfferRequestEntity,
		nullable: false,
		fieldName: 'offer_request_id',
	})
	offerRequest!: OfferRequestEntity;

	@Property({ columnType: 'text', nullable: false })
	role!: MessageRole;

	@Property({ columnType: 'text', nullable: false })
	content!: string;

	@Property({
		columnType: 'text',
		nullable: false,
		default: AttachmentType.NONE,
		fieldName: 'attachment_type',
	})
	attachmentType!: AttachmentType;

	@Property({ length: 500, nullable: true, fieldName: 'attachment_url' })
	attachmentUrl?: string;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_create',
	})
	dateCreate!: Date;
}
