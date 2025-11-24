import { registerEnumType } from '@nestjs/graphql';

export enum CatalogProductActionType {
	HIT = 'HIT',
	ORDER = 'ORDER',
}

registerEnumType(CatalogProductActionType, {
	name: 'CatalogProductActionType',
	description: 'Тип действия с товаром: пробит или заказан',
});
