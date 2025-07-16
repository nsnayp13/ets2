import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'ordr', tableName: 'refund_request_status' })
export class RefundRequestStatusEntity {
	@PrimaryKey()
	id!: number;

	@Property()
	name!: string;
}
