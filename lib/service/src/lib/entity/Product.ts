import {
  Collection,
  Entity,
  Index, ManyToOne, OneToMany, OneToOne,
  PrimaryKey,
  Property,
} from '@mikro-orm/core';
import {Brand} from "./Brand";
import {ProductShortName, YaDirectAds} from "../entity_new";
import {Offer} from "./Offer";
import {CrossGroup} from "./CrossGroup";

@Entity({schema: 'prdt'})
export class Product {


  @PrimaryKey({columnType: 'bigint'})
  id!: number;

  @Property({length: 6, defaultRaw: 'now()'})
  dc!: Date;

  @Index({name: 'product_dm_idx'})
  @Property({length: 6, defaultRaw: 'now()'})
  dm!: Date;

  @Index({name: 'product_idx_oem'})
  @Property({length: 50})
  oem!: string;

  @ManyToOne({
    entity: () => Brand,
    //
    //
    index: 'product_idx_brand',
  })
  brand!: Brand;


  @OneToMany(() => Offer, (offer) => offer.product)
  offers = new Collection<Offer>(this);


  @ManyToOne({
    entity: () => CrossGroup,
    nullable: true,
  })
  crossGroup: CrossGroup | null;


  //
  // @Index({name: 'product_idx_name'})
  // @Property({length: 255, nullable: true})
  // name?: string;
  //
  // @Index({name: 'idx_product_cross_group'})
  // @Property({columnType: 'int8', nullable: true})
  // crossGroupOld?: string;
  //

  //
  // @Index({name: 'product_idx_weight'})
  // @Property({columnType: 'numeric', nullable: true})
  // weight?: string;
  //
  // @Index({name: 'product_idx'})
  // @Property({default: false})
  // makeDel: boolean = false;
  //
  // @Unique({name: 'product_idx1'})
  // @Property({nullable: true})
  // idAllNum?: number;
  //
  // @Property({length: 255, nullable: true})
  // vendorNumber?: string;
  //
  // @Property({nullable: true})
  // qtp?: number;
  //
  // // @Index({ name: 'product_idx_code_1c' })
  // // @Property({ fieldName: 'code_1c', length: 8, nullable: true })
  // // code1c?: string;
  //
  // @Property({fieldName: 'name_1c', length: 255, nullable: true})
  // name1c?: string;
  //
  // @ManyToOne({
  //   entity: () => ProductGroup,
  //
  //   //
  //   nullable: true,
  //   index: 'product_idx2',
  //   ref: true,
  // })
  // productGroup?: Ref<ProductGroup>;
  //
  // @ManyToOne({
  //   entity: () => ProductType,
  //
  //   defaultRaw: '5',
  //   index: 'product_idx3',
  //   ref: true,
  // })
  // productType!: Ref<ProductType>;
  //
  // @Property({columnType: 'text', nullable: true})
  // comment?: string;
  //
  // @Property({nullable: true})
  // nameEn?: string;
  //
  // @OneToMany(() => Kit, (kit) => kit.part)
  // kitProducts = new Collection<Kit>(this);
  //

  //
  // @OneToMany(() => ProductSpecialGroup, (group) => group.product)
  // specialGroups = new Collection<ProductSpecialGroup>(this);
  //
  // // @OneToOne({ entity: () => LoyaltyProductParam,  ref: true })
  // // loyaltyProductParam!: Ref<LoyaltyProductParam>;
  //
  // @OneToMany(() => LoyaltyProductOffer, (loyaltyOffers) => loyaltyOffers.product)
  // loyaltyOffers = new Collection<LoyaltyProductOffer>(this);
  //
  // @OneToMany(() => RealizationProduct, (rp) => rp.product)
  // realizationProduct = new Collection<RealizationProduct>(this);
  //
  // @OneToMany(() => LoyaltyRealization, (lr) => lr.product)
  // loyaltyRealizations = new Collection<LoyaltyRealization>(this);
  //
  // // @OneToMany(() => Kit, (kit) => kit.part)
  // // kitsProducts = new Collection<Kit>(this);
  //
  // // @OneToOne({ entity: () => KitMain,  primary: true })
  // // kit: KitMain;


  @OneToOne(() => YaDirectAds, {mappedBy: 'product'})
  yaDirectAd: YaDirectAds;

  @OneToOne(() => ProductShortName, {mappedBy: 'product'})
  productShortName: ProductShortName;
}
