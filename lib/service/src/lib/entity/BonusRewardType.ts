import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class BonusRewardType {
  @PrimaryKey()
  id!: number;

  @Property({ length: 255 })
  title!: string;
}
