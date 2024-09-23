import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class RequisiteMoneyOperation {
  @Property({ length: 6 })
  operationDate!: Date;

  @Property({ columnType: 'int8', nullable: true })
  requisiteId?: string;

  @Property({ nullable: true })
  contractTitle?: string;

  @Property({ nullable: true })
  releaseTitle?: string;

  @Property({ nullable: true })
  operationType?: boolean;

  @Property({ nullable: true })
  dealType?: string;

  @Property({ columnType: 'numeric', nullable: true })
  operationSum?: string;

  @Property({ nullable: true })
  delay?: number;

  @Property({ columnType: 'numeric', nullable: true })
  credit?: string;

  @PrimaryKey({ columnType: 'int8' })
  id!: string;
}
