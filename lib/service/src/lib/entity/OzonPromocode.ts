import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Requisite} from './Requisite';

@Entity({schema: 'marketing'})
export class OzonPromocode {
  [OptionalProps]?: 'received';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property()
  price!: number;

@ManyToOne({entity: () => Requisite,, nullable:
  true
}

)
requisite ? : Requisite;

@Property({length: 6})
dateCreate!
:
Date;

@Property({length: 6, nullable: true})
dateReceive ? : Date;

@Property({length: 255, nullable: true})
promocode ? : string;

@Property({default: false})
received
:
boolean = false;
}
