import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Opponent } from './Opponent';

@Entity({ schema: 'ordr' })
export class LastOpponentPrice {
  [OptionalProps]?: 'dt';

  @ManyToOne({ entity: () => Opponent, primary: true })
  opponet!: Opponent;

  @PrimaryKey({ columnType: 'int8' })
  productId!: string;

  @Property({ length: 6, defaultRaw: 'now()' })
  dt!: Date;

  @Property({ columnType: 'numeric' })
  price!: string;

  @Property({ nullable: true, default: false })
  updated?: boolean = false;
}
