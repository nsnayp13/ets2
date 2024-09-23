import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class BxLostCalls {
  @PrimaryKey()
  id!: number;

  @Property({ columnType: 'int8', nullable: true })
  numFrom?: string;

  @Property({ columnType: 'int8', nullable: true })
  bxUserId?: string;

  @Property({ nullable: true })
  duration?: number;

  @Property({ length: 6, nullable: true })
  date?: Date;
}
