import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {MultiplicitySaleTemplate} from './MultiplicitySaleTemplate';
import {Product} from './Product';
import {UserEntity} from './UserEntity';

@Entity({schema: 'prdt'})
@Unique({name: 'multiplicity_sale_idx', properties: ['multiplicitySaleTemplate', 'product']})
export class MultiplicitySale {
  [OptionalProps]?: 'dateChange' | 'multQtySale' | 'multiplicitySaleTemplate';

  @ManyToOne({entity: () => Product,})
  product!: Product;

  @Property({default: 1})
  multQtySale: number = 1;

@ManyToOne({entity: () => MultiplicitySaleTemplate,, defaultRaw:
  '1'
}

)
multiplicitySaleTemplate!
:
MultiplicitySaleTemplate;

@ManyToOne({entity: () => UserEntity, nullable: true})
user ? : UserEntity;

@Property({defaultRaw: 'now()'})
dateChange!
:
Date;

@PrimaryKey({columnType: 'int8'})
id!
:
string;
}
