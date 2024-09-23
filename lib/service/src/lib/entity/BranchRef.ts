import { Entity, ManyToOne, OptionalProps, Property } from '@mikro-orm/core';
import { Branch } from './Branch';
import { DDiscountType } from './DDiscountType';

@Entity({ schema: 'mngr' })
export class BranchRef {
  [OptionalProps]?: 'daysInc' | 'dc';

  @ManyToOne({ entity: () => Branch, fieldName: 'branch_from', primary: true })
  branchFrom!: Branch;

  @ManyToOne({ entity: () => Branch, fieldName: 'branch_to', primary: true })
  branchTo!: Branch;

  @Property({ length: 6, defaultRaw: 'now()' })
  dc!: Date;

  @Property({ columnType: 'int2', default: 0 })
  daysInc: number = 0;

  @ManyToOne({ entity: () => DDiscountType, fieldName: 'discount_type', nullable: true })
  discountType?: DDiscountType;
}
