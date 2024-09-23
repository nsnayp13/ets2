import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class CompanyType {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  name?: string;
}
