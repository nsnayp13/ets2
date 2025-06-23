import {
	Entity,
	Index,
	ManyToOne,
	OptionalProps,
	PrimaryKey,
	Property,
	Unique,
} from '@mikro-orm/core';
import { BusinessProcessConstant } from './BusinessProcessConstant';
import { BusinessTransaction } from './BusinessTransaction';
import { ContractMutualSettlement } from './ContractMutualSettlement';
import { Document } from './Document';

@Entity({ schema: 'cstmr' })
@Index({
	name: 'mutual_settlement_idx1',
	properties: ['contractMutualSettlement', 'period', 'documentRec'],
})
@Unique({ name: 'mutual_settlement_idx', properties: ['period', 'documentRec', 'lineN'] })
export class MutualSettlement {
	[OptionalProps]?: 'accountsPayable' | 'accountsReceivable' | 'sum';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6 })
	period!: Date;

	@ManyToOne({ entity: () => Document })
	documentRec!: Document;

	@Property()
	lineN!: number;

	@ManyToOne({ entity: () => ContractMutualSettlement })
	contractMutualSettlement!: ContractMutualSettlement;

	@ManyToOne({
		entity: () => Document,

		index: 'mutual_settlement_idx2',
	})
	documentDeal!: Document;

	@ManyToOne({ entity: () => BusinessTransaction })
	businessTransaction!: BusinessTransaction;

	@ManyToOne({ entity: () => BusinessProcessConstant })
	movementType!: BusinessProcessConstant;

	@Property({ columnType: 'numeric', defaultRaw: '0' })
	sum!: string;

	@Property({ columnType: 'bit', length: 1 })
	recordKind!: unknown;

	@Property({ columnType: 'numeric', defaultRaw: '0' })
	accountsPayable!: string;

	@Property({ columnType: 'numeric', defaultRaw: '0' })
	accountsReceivable!: string;
}
