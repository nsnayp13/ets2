import {Entity, OneToOne, PrimaryKey, Property} from "@mikro-orm/core";
import {Product} from "../entity";

@Entity({schema: 'public'})
export class YaDirectAds {
  @PrimaryKey()
  id!: number;

  @OneToOne(() => Product, {nullable: false})
  product: Product;

  @Property({nullable: true})
  partnerId: number | null;

  @Property({nullable: true})
  companyId: number | null;

  @Property({nullable: true})
  groupId: number | null;

  @Property({nullable: true})
  adId: number | null;

  @Property({nullable: true, type: 'array'})
  keywordsIds: number[] | null;

  @Property({nullable: false, default: false})
  active = false;

  @Property({nullable: false, default: false})
  handStopped = false;

}
