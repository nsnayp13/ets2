import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class UserCheck {
  @PrimaryKey()
  customerId!: number;

  @Property({ columnType: 'json', nullable: true })
  json?: any;
}
