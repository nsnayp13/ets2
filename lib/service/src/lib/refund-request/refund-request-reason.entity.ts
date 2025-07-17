import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'refund_request_reason' })
export class RefundRequestReasonEntity {
	@PrimaryKey()
	id!: number;

	@Property()
	name!: string;
}
