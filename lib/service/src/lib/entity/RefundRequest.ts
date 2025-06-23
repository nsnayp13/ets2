import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Brand } from './Brand';
import { Customer } from './Customer';
import { RefundRequestReason } from './RefundRequestReason';
import { RefundRequestStatus } from './RefundRequestStatus';
import { Requisite } from './Requisite';

@Entity()
export class RefundRequest {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Requisite })
	contractor!: Requisite;

	@ManyToOne({ entity: () => Customer })
	customer!: Customer;

	@Property()
	contactFullName!: string;

	@Property({ columnType: 'date' })
	documentDate!: string;

	@Property()
	documentNumber!: string;

	@ManyToOne({ entity: () => Brand, nullable: true })
	brand?: Brand;

	@ManyToOne({ entity: () => RefundRequestReason })
	reason!: RefundRequestReason;

	@ManyToOne({ entity: () => RefundRequestStatus })
	status!: RefundRequestStatus;

	@Property({ length: 6 })
	dateCreate!: Date;

	@Property({ nullable: true })
	contactFullNameRp?: string;

	@Property({ nullable: true })
	contactPosition?: string;

	@Property({ nullable: true })
	contactPositionRp?: string;

	@Property({ columnType: 'uuid', nullable: true, defaultRaw: 'uuid_generate_v1()' })
	uuid?: string;

	@Property({ nullable: true })
	documentOriginNumber?: string;

	@Property({ columnType: 'date', nullable: true })
	documentOriginDate?: string;
}
