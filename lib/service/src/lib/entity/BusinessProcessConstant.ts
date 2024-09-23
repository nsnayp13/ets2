import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class BusinessProcessConstant {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ fieldName: 'idrref_1c', columnType: 'uuid' })
  idrref1c!: string;

  @Property({ length: 250 })
  nameGroup!: string;

  @Property({ length: 250 })
  name!: string;

  @Property({ nullable: true })
  description?: string;
}
