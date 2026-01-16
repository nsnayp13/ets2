import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ContractorEntity } from '../entity/contractor.entity';
import { UserEntity } from '../user/user.entity';

@Entity({ schema: 'public', tableName: 'order_onec_status' })
export class OrderOnecStatusEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ columnType: 'varchar', fieldName: 'number' })
	number!: string;

	@Property({ type: Date, fieldName: 'dc' })
	dc!: Date;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'user_id' })
	user?: UserEntity | null;

	@Property({ columnType: 'text' })
	status!: string;

	@Property({ columnType: 'int4', nullable: true, fieldName: 'has_reserve' })
	hasReserve?: number | null;

	@ManyToOne({
		entity: () => ContractorEntity,
		nullable: true,
		fieldName: 'contractor_id',
	})
	contractor?: ContractorEntity | null;

	@Property({ columnType: 'numeric', nullable: true, fieldName: 'order_sum' })
	orderSum?: number | null;

	@Property({ columnType: 'numeric', nullable: true, fieldName: 'realization_sum' })
	realizationSum?: number | null;

	@Property({ type: Date, columnType: 'timestamp', nullable: true, fieldName: 'realization_dc' })
	realizationDc?: Date | null;

	@Property({
		columnType: 'jsonb',
		nullable: true,
	})
	bitrix: {
		/** ID сделки в Bitrix */
		dealId?: string | null;
		/** Стадия сделки в Bitrix */
		stageId?: string | null;
	} | null;
}
