import {Entity, OneToOne, Property} from "@mikro-orm/core";
import {Product} from "../entity";

@Entity({schema: 'public'})
export class ProductShortName {

  @OneToOne(() => Product, {primary: true, type: 'bigint', nullable: false})
  product: Product;

  @Property({length: 150, nullable: false})
  name: string;


}
