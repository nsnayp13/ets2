import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class InformationSource {
  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Property({ length: 255 })
  name!: string;

  @Property({ columnType: 'text' })
  description!: string;
}
