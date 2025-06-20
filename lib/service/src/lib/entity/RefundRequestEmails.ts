import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { RefundRequest } from './RefundRequest';

@Entity()
export class RefundRequestEmails {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => RefundRequest })
	refundRequest!: RefundRequest;

	@Property({ nullable: true })
	email?: string;
}
