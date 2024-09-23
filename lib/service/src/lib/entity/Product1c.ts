import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';

@Entity({tableName: 'product_1c'})
export class Product1c {
  [OptionalProps]?: 'markDel';

  @Property({fieldName: 'idref_1c', columnType: 'uuid'})
  idref1c!: string;

  @Index({name: 'product_1c_idx2'})
  @Property({fieldName: 'code_1c', length: 8})
  code1c!: string;

@ManyToOne({entity: () => Product,, index:
  'product_1c_idx1'
}

)
product!
:
Product;

@Property({fieldName: 'brand_1c', nullable: true})
brand1c ? : string;

@Property({fieldName: 'name_1c', nullable: true})
name1c ? : string;

@Property({default: false})
markDel
:
boolean = false;

@Index({name: 'product_1c_idx'})
@Property({columnType: 'int8'})
version!
:
string;

@PrimaryKey({columnType: 'int8'})
id!
:
string;
}
