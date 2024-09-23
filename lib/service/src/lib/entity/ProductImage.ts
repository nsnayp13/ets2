import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';

@Entity({schema: 'prdt'})
export class ProductImage {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'product_image_idx'
}

)
product!
:
Product;

@Property({length: 255})
imagePath!
:
string;
}
