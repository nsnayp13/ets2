import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'common' })
export class ReceiverType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255 })
  name!: string;
}
