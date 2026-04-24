import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ContractorEntity } from '../entity/contractor.entity';
import { AccountEntity } from '../account/account.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { RealizationEntity } from '../realization/realization.entity';
import { RefundRequestReasonEntity } from './refund-request-reason.entity';
import { RefundRequestStatusEntity } from './refund-request-status.entity';
import { RefundRequestRepository } from './refund-request.repository';
import { RefundRequestId } from './refund-request-id.type';
import { RefundRequestQualitySubtypeType } from './refund-request.types';

@Entity({ schema: 'public', tableName: 'refund_request', repository: () => RefundRequestRepository })
export class RefundRequestEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: RefundRequestId;

	@ManyToOne({ entity: () => ContractorEntity, fieldName: 'contractor_id' })
	contractor!: ContractorEntity;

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

	@Property({ nullable: true, length: 64 })
	qualitySubtype?: RefundRequestQualitySubtypeType | null;

	/** `statusId = 1` — draft, `statusId = 2` — первая post-submit стадия отправленной заявки. */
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

	@Property({ columnType: 'uuid', nullable: true, fieldName: 'idref_1c' })
	onecId?: string | null;

	@Property({ nullable: true, length: 50 })
	documentOriginNumber?: string;

	@Property({ columnType: 'date', nullable: true })
	documentOriginDate?: Date;

	/** Связь с документом реализации (`ordr.realization`), выбранным при создании заявки. */
	@ManyToOne(() => RealizationEntity, {
		nullable: true,
		fieldName: 'realization_id',
	})
	realization?: RealizationEntity | null;

	/**
	 * Выбор менеджера при переводе в согласованные статусы (например «везти на склад»).
	 * Не относится к интеграции Bitrix.
	 */
	@Property({ columnType: 'boolean', nullable: true, fieldName: 'deliver_to_warehouse' })
	deliverToWarehouse: boolean | null = null;

	/** Интеграция Bitrix24 (сделка, открытая линия и т.д.) появляется только после submit, не в draft. */
	@Property({ columnType: 'jsonb', nullable: true, default: null })
	bitrix?: {
		dealId?: string;
		chatId?: string;
		contactId?: string;
		leadId?: number;
	} | null;
}
