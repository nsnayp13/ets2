import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class RequisiteType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255, nullable: true })
  title?: string;

  @Property({ fieldName: 'idrref_1c', columnType: 'uuid' })
  idrref1c!: string;
}
