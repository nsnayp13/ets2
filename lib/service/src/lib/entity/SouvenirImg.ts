import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';

@Entity({schema: 'prdt'})
export class SouvenirImg {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property({columnType: 'int8', nullable: true})
  nomenkId?: string;

  @Property({columnType: 'text', nullable: true})
  filename?: string;

@ManyToOne({entity: () => Product,, nullable:
  true
}

)
product ? : Product;
}
