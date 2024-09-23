import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Session } from './Session';

@Entity({ schema: 'hstry' })
export class HitExtDeprecated {
  [OptionalProps]?: 'dc' | 'hasRef';

  @ManyToOne({ entity: () => Session, primary: true })
  session!: Session;

  @PrimaryKey({ length: 6, defaultRaw: 'now()' })
  dc!: Date;

  @Property({ default: false })
  hasRef: boolean = false;

  @Property({ columnType: 'json', nullable: true })
  offers?: any;

  @Property({ columnType: 'json', nullable: true })
  params?: any;
}
