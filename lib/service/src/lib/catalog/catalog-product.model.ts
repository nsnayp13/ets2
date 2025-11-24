import { Field, Int, ObjectType } from '@nestjs/graphql';
import { StockType } from '../product/stock/stock-type.enum';
import { CatalogProductActionType } from './catalog-product-action-type.enum';

@ObjectType()
export class CatalogProductImageModel {
	@Field()
	link: string;

	@Field({ nullable: true })
	description?: string;
}

@ObjectType()
export class CatalogProductOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	catalogProductId: number;

	@Field(() => Int)
	catalogLevelId: number;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	description?: string;

	@Field({ nullable: true })
	positionNumber?: string;

	@Field({ nullable: true })
	productId: string | null;

	@Field(() => String, { nullable: true })
	productIdInt: string | null;

	@Field({ nullable: true })
	productNumber?: string;

	@Field({ nullable: true })
	originalProductId: string | null;

	@Field({ nullable: true })
	originalProductNumber?: string;

	@Field({ nullable: true })
	url?: string;

	@Field({ nullable: true })
	qty?: string;

	@Field()
	isActual: boolean;

	@Field({ nullable: true })
	placemarkX?: number;

	@Field({ nullable: true })
	placemarkY?: number;

	@Field({ nullable: true })
	placemarkWidth?: number;

	@Field({ nullable: true })
	placemarkHeight?: number;

	@Field({ nullable: true })
	info?: string;

	@Field({ nullable: true })
	oem?: string;

	@Field({ nullable: true })
	brand?: string;

	@Field(() => [CatalogProductImageModel], { nullable: true })
	images?: CatalogProductImageModel[];

	@Field(() => StockType, { nullable: true })
	stockType?: StockType;

	@Field(() => CatalogProductActionType, { nullable: true })
	actionType?: CatalogProductActionType;
}
