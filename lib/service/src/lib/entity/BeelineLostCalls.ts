import { Entity, PrimaryKey, Property, Unique } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class BeelineLostCalls {
  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'int8' })
  numFrom!: string;

  @Property({ columnType: 'int8' })
  numTo!: string;

  @Property()
  numInternal!: number;

  @Property()
  duration!: number;

  @Property({ length: 255, nullable: true })
  direction?: string;

  @Property({ length: 6, nullable: true })
  date?: Date;

  @Unique({ name: 'beeline_lost_calls_idx' })
  @Property({ columnType: 'int8', nullable: true })
  callId?: string;

  @Property({ nullable: true })
  mismatch?: boolean;

  @Property({ length: 255, nullable: true })
  email?: string;

  @Property({ nullable: true })
  successfullyAdded?: boolean;
}
