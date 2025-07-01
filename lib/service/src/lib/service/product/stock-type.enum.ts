import { registerEnumType } from '@nestjs/graphql';

export enum StockType {
	PRODUCT_IN_STOCK = 'PRODUCT_IN_STOCK',
	PRODUCT_IN_PARTNER = 'PRODUCT_IN_PARTNER',
	CROSS_IN_STOCK = 'CROSS_IN_STOCK',
	CROSS_IN_PARTNER = 'CROSS_IN_PARTNER',
	NO_ONE = 'NO_ONE',
}

registerEnumType(StockType, {
	name: 'StockType',
	description: 'Тип наличия товара',
});
