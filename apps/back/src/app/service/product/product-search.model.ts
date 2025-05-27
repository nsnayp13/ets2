import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';

export enum StockType {
	PRODUCT_IN_STOCK = 1,
	PRODUCT_IN_PARTNER = 2,
	CROSS_IN_STOCK = 3,
	CROSS_IN_PARTNER = 4,
	NO_ONE = 5,
}

registerEnumType(StockType, {
	name: 'StockType', // Имя типа в GraphQL-схеме
	description: 'Тип наличия товара', // Опциональное описание
});

@ObjectType()
export class ProductSearch {
	@Field(() => Number)
	id: number;

	@Field()
	crossInStock?: boolean;

	@Field()
	crossInPartner?: boolean;

	@Field()
	productInStock?: boolean;

	@Field()
	productInPartner?: boolean;

	@Field({ nullable: true })
	name?: string;

	@Field({ nullable: true })
	brand?: string;

	@Field({ nullable: true })
	oem?: string;

	@Field(() => Number)
	hitId: number;

	@Field({ nullable: true })
	hitKey?: string;

	@Field({ nullable: true })
	total?: number;

	@Field({ nullable: true })
	department?: number;

	@Field(() => StockType, { nullable: true })
	stockType?: StockType;
}
