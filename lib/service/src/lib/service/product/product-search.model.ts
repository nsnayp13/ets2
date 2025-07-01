import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';
import { ProductStockModel } from './product-stock.model';

export enum StockType {
	PRODUCT_IN_STOCK = 'PRODUCT_IN_STOCK',
	PRODUCT_IN_PARTNER = 'PRODUCT_IN_PARTNER',
	CROSS_IN_STOCK = 'CROSS_IN_STOCK',
	CROSS_IN_PARTNER = 'CROSS_IN_PARTNER',
	NO_ONE = 'NO_ONE',
}

registerEnumType(StockType, {
	name: 'StockType', // Имя типа в GraphQL-схеме
	description: 'Тип наличия товара', // Опциональное описание
});

@ObjectType()
export class ProductSearch extends ProductStockModel {
	@Field(() => Number)
	hitId: number;

	@Field({ nullable: true })
	hitKey?: string;

	@Field({ nullable: true })
	total?: number;

	@Field({ nullable: true })
	department?: number;
}
