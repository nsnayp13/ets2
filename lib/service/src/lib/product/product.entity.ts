import {
	Collection,
	DeferMode,
	Entity,
	Index,
	ManyToOne,
	OneToMany,
	OneToOne,
	PrimaryKey,
	Property,
} from '@mikro-orm/core';

import { OfferEntity } from '../offer/offer.entity';
import { ProductTypeEntity } from '../testEntity/product-type.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { CrossGroupEntity } from '../testEntity/cross-group.entity';
import { ProductShortName } from './short-name/product-short-name';
import { KitMainEntity } from '../kit/kit-main.entity';
import { StockType } from './stock/stock-type.enum';
import { AlternativeEntity } from '../alternative/alternative.entity';
import { ProductImageEntity } from './image/product-image.entity';
import { YaDirectAds } from '../ya-direct/ya-direct-ads';
import { LoyaltyProductOfferEntity } from '../loyalty/product/loyalty-product-offer.entity';
import { LoyaltyRealizationEntity } from '../loyalty/realization/loyalty-realization.entity';
import { Product1cEntity } from './product-1c.entity';
import { ProductParamEntity } from './product-param.entity';
import { ProductRepository } from './product.repository';

export type ProductDimensions = {
	width?: number | null;
	height?: number | null;
	depth?: number | null;
};

@Entity({ schema: 'prdt', tableName: 'product', repository: () => ProductRepository })
export class ProductEntity {
	@PrimaryKey({ columnType: 'bigint', type: 'int' })
	id!: number;

	@Property({ persist: false, trackChanges: false })
	stockType?: StockType; // виртуальное поле, не отслеживается Unit of Work

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate!: Date;

	@Index({ name: 'product_idx_oem' })
	@Property({ length: 50, nullable: false })
	oem: string;

	@ManyToOne({ entity: () => BrandEntity, nullable: false })
	brand: BrandEntity;

	@OneToMany(() => OfferEntity, offer => offer.product)
	offers = new Collection<OfferEntity>(this);

	@OneToOne(() => KitMainEntity, kit => kit.product, { nullable: true })
	kitMain: KitMainEntity | null;

	@OneToMany(() => AlternativeEntity, alter => alter.product)
	alternatives = new Collection<AlternativeEntity>(this);

	@OneToMany(() => ProductImageEntity, offer => offer.product)
	images = new Collection<ProductImageEntity>(this);

	// @OneToMany(() => KitMainEntity, offer => offer.product)
	// kitMain = new Collection<KitMainEntity>(this);

	// @ManyToOne({ entity: () => KitMainEntity, nullable: true })
	// kitMain: KitMainEntity | null;

	@ManyToOne({
		entity: () => CrossGroupEntity,
		nullable: true,
		persist: false,
		trackChanges: false,
	})
	crossGroup: CrossGroupEntity | null;

	@Property({ length: 50, nullable: true, fieldName: 'cross_group_old' })
	crossGroupIdOld: number | null;

	@Property({ length: 255, nullable: true })
	name?: string;

	@Property({ nullable: true, fieldName: 'product_group_id' })
	groupId: number | null;

	//
	// @Index({name: 'idx_product_cross_group'})
	// @Property({columnType: 'int8', nullable: true})
	// crossGroupOld?: string;
	//

	@Index({ name: 'product_idx_weight' })
	@Property({ columnType: 'numeric', nullable: true })
	weight?: string;

	@Property({ columnType: 'jsonb', nullable: true, persist: false })
	dimensions?: ProductDimensions | null;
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
	@ManyToOne({
		entity: () => ProductTypeEntity,
		defaultRaw: '5',
		nullable: false,
	})
	productType: ProductTypeEntity;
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
	@OneToMany(() => LoyaltyProductOfferEntity, loyaltyOffers => loyaltyOffers.product)
	loyaltyOffers = new Collection<LoyaltyProductOfferEntity>(this);

	@OneToMany(() => LoyaltyRealizationEntity, lr => lr.product)
	loyaltyRealizations = new Collection<LoyaltyRealizationEntity>(this);
	//
	// @OneToMany(() => RealizationProduct, (rp) => rp.product)
	// realizationProduct = new Collection<RealizationProduct>(this);
	//
	// // @OneToMany(() => Kit, (kit) => kit.part)
	// // kitsProducts = new Collection<Kit>(this);
	//
	// // @OneToOne({ entity: () => KitMain,  primary: true })
	// // kit: KitMain;

	// @OneToOne(() => YaDirectAds, {mappedBy: 'product'})
	// yaDirectAd: YaDirectAds;
	//
	// @OneToOne(() => ProductShortName, {mappedBy: 'product'})
	// productShortName: ProductShortName;

	@OneToOne(() => YaDirectAds, { mappedBy: 'product', deferMode: DeferMode.INITIALLY_DEFERRED })
	yaDirectAd: YaDirectAds;

	@OneToOne(() => ProductShortName, {
		mappedBy: 'product',
		deferMode: DeferMode.INITIALLY_DEFERRED,
	})
	productShortName: ProductShortName;

	@OneToOne(() => Product1cEntity, { nullable: true, mappedBy: 'product' })
	product1c?: Product1cEntity | null;

	@OneToMany(() => ProductParamEntity, param => param.product)
	params = new Collection<ProductParamEntity>(this);
}
