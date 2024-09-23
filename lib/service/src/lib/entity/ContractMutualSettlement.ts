import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { ContractType } from './ContractType';
import { DCurrency } from './DCurrency';
import { Partner } from './Partner';
import { Requisite } from './Requisite';

@Entity({ schema: 'cstmr' })
export class ContractMutualSettlement {
  [OptionalProps]?: 'currency' | 'dealAutoClose' | 'markDel';

  @PrimaryKey()
  id!: string;

  @Property({ columnType: 'int8' })
  version!: string;

  @Property({ default: false })
  markDel: boolean = false;

  @Unique({ name: 'contract_mutual_settlement_idx' })
  @Property({ fieldName: 'code_1c', length: 8 })
  code1c!: string;

  @ManyToOne({ entity: () => Requisite })
  contractor!: Requisite;

  @Property({ length: 70, nullable: true })
  name?: string;

  @Property({ default: true })
  dealAutoClose: boolean = true;

  @ManyToOne({ entity: () => DCurrency, default: 'RUB' })
  currency!: DCurrency;

  @ManyToOne({ entity: () => ContractType })
  contractType!: ContractType;

  @Property({ length: 6 })
  dataBegin!: Date;

  @Property({ length: 6, nullable: true })
  dataEnd?: Date;

  @Property({ columnType: 'numeric', nullable: true })
  maxCredit?: string;

  @Property({ length: 20, nullable: true })
  number?: string;

  @ManyToOne({ entity: () => Partner })
  department!: Partner;

  @Property({ nullable: true })
  debtPaymentTerm?: number;

  @Property()
  isMain!: boolean;

  @Property({ fieldName: 'idrref_1c', columnType: 'uuid', nullable: true })
  idrref1c?: string;
}
