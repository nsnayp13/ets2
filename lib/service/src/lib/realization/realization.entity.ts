import {
	Collection,
	Entity,
	ManyToOne,
	OneToMany,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';
// import {swaggerClass, swaggerProperty} from 'koa-swagger-decorator';

import { RealizationProductEntity } from '../realization-product/realization-product.entity';
import { DepartmentEntity } from '../department/department.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { ClientEntity } from '../entity/client.entity';
import { LoyaltyRewardEntity } from '../loyalty/reward/loyalty-reward.entity';
import { BonusPersonRewardEntity } from '../bonus/bonus-person-reward.entity';
import { UserEntity } from '../user/user.entity';
import { RealizationRepository } from './realization.repository';

// @swaggerClass()
@Entity({ schema: 'ordr', tableName: 'realization', repository: () => RealizationRepository })
export class RealizationEntity {
	// @swaggerProperty({type: 'string', required: true})
	// @Index({name: 'realization_idx1'})
	// @Property({columnType: 'bpchar', length: 8})
	// contractorCode!: unknown;

	// @swaggerProperty({type: 'string', required: true})

	@Property({ length: 6 })
	period!: Date;

	// @swaggerProperty({type: 'string', required: true})
	@Property({ columnType: 'numeric' })
	debit!: number;

	// @swaggerProperty({type: 'boolean', required: true})

	@Property()
	isPaid!: boolean;

	// @swaggerProperty({type: 'string', required: true})
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 255 })
	businessTrans!: string;

	@ManyToOne({ entity: () => DepartmentEntity, nullable: false, fieldName: 'partner_id' })
	department: DepartmentEntity;

	// @swaggerProperty({type: 'string', required: true})
	// @Index({name: 'realization_idx3'})
	@Property({ nullable: true })
	datePayment?: Date;

	// @swaggerProperty({type: 'string', required: true})
	@Property({ length: 250, nullable: true })
	docName?: string;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'author_id' })
	author?: UserEntity;

	// @swaggerProperty({type: 'boolean', required: true})
	//   @Property({default: false})
	//   invoiceReceived
	//     :
	//     boolean = false;

	@ManyToOne({ entity: () => ContractorEntity, fieldName: 'contractor_id' })
	contractor: ContractorEntity;

	/** GUID документа реализации в 1С (Ref_Key). */
	@Property({ length: 100, nullable: true, fieldName: 'onec_id', columnType: 'uuid' })
	onecId?: string | null;

	@ManyToOne({ entity: () => ClientEntity, nullable: true, fieldName: 'company_department_id' })
	client?: ClientEntity;

	@OneToMany(() => RealizationProductEntity, product => product.realization)
	realizationProducts = new Collection<RealizationProductEntity>(this);

	@OneToOne(() => LoyaltyRewardEntity, reward => reward.realization, { nullable: true })
	loyaltyReward?: LoyaltyRewardEntity;

	@OneToOne(() => BonusPersonRewardEntity, reward => reward.realization, { nullable: true })
	bonusPersonReward?: BonusPersonRewardEntity;

	// @Formula('sum(debit)')
	// sum?: number;
}
