import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyEntity } from '../entity/company.entity';
import { AccountEntity } from '../account/account.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { RefundRequestReasonEntity } from './refund-request-reason.entity';
import { RefundRequestStatusEntity } from './refund-request-status.entity';

@Entity({ schema: 'public', tableName: 'refund_request' })
export class RefundRequestEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne(() => CompanyEntity)
	contractor!: CompanyEntity;

	@ManyToOne(() => AccountEntity)
	customer!: AccountEntity;

	@Property({ length: 255 })
	contactFullName!: string;

	@Property({ columnType: 'date' })
	documentDate!: Date;

	@Property({ length: 50 })
	documentNumber!: string;

	@ManyToOne(() => BrandEntity, { nullable: true })
	brand?: BrandEntity;

	@ManyToOne(() => RefundRequestReasonEntity)
	reason!: RefundRequestReasonEntity;

	@ManyToOne(() => RefundRequestStatusEntity)
	status!: RefundRequestStatusEntity;

	@Property({ length: 6 })
	dateCreate!: Date;

	@Property({ nullable: true, length: 255 })
	contactFullNameRp?: string;

	@Property({ nullable: true, length: 255 })
	contactPosition?: string;

	@Property({ nullable: true, length: 255 })
	contactPositionRp?: string;

	@Property({ columnType: 'uuid', nullable: true, defaultRaw: 'uuid_generate_v1()' })
	uuid?: string;

	@Property({ nullable: true, length: 50 })
	documentOriginNumber?: string;

	@Property({ columnType: 'date', nullable: true })
	documentOriginDate?: Date;

	@Property({ columnType: 'jsonb', nullable: true, default: null })
	bitrix?: { dealId?: string; chatId?: string; contactId?: string; leadId?: number } | null;
}
