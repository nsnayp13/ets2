import { Field, Float, ObjectType } from '@nestjs/graphql';
import { OfferCalculatedType } from './offer-calculated.type';
import { ItemModel } from '../basket/model/item.model';

@ObjectType()
export class OfferCalculatedDimensions {
	@Field(() => Float, { nullable: true, description: 'Ширина, см' })
	width?: number | null;

	@Field(() => Float, { nullable: true, description: 'Высота, см' })
	height?: number | null;

	@Field(() => Float, { nullable: true, description: 'Глубина, см' })
	depth?: number | null;
}

@ObjectType()
export class OfferCalculatedDelivery {
	@Field(() => Number, { description: 'Срок доставки в днях (от склада до клиента)' })
	srok: number;
	@Field(() => Number, { nullable: true, description: 'Срок авиадоставки в днях, если доступно' })
	aviaSrok: number | null;
	@Field(() => Number, { nullable: true, description: 'Стоимость авиадоставки, если доступно' })
	aviaPrice: number | null;
}

@ObjectType()
export class OfferCalculatedPricelist {
	@Field(() => Number, {
		nullable: true,
		description: 'ID направления (department/партнёр склада) для группировки авиа по направлениям',
	})
	departmentId?: number | null;
	@Field(() => Number, { description: 'Идентификатор прайс-листа (склада)' })
	id: number;
	@Field(() => Boolean, { description: 'Признак, что это наш (ЕТС) склад' })
	isEts: boolean;
	@Field(() => Number, { description: 'Вероятность выполнения доставки (по данным склада)' })
	probability: number;
	@Field(() => String, { description: 'Название прайс-листа' })
	name: string;
	@Field(() => String, { description: 'Краткое название прайс-листа (например, "ЕТС" или "ПС")' })
	shortName: string;
}

@ObjectType()
export class OfferCalculatedRivalPrice {
	@Field(() => String, { description: 'Название прайс-листа конкурента' })
	name: string;
	@Field(() => Number, { description: 'Цена конкурента' })
	price: number;
}

@ObjectType()
export class OfferCalculatedPrices {
	@Field(() => Number, {
		description: 'Итоговая цена для клиента с учетом всех скидок и коэффициентов',
	})
	price: number;
	@Field(() => Number, { nullable: true, description: 'Специальная цена для клиента, если есть' })
	specialPrice: number | null;
	@Field(() => [OfferCalculatedRivalPrice], {
		description: 'Список цен конкурентов по этому товару',
	})
	rivalPrices: OfferCalculatedRivalPrice[];
	@Field(() => Number, { description: 'Исходная цена из прайс-листа без скидок и коэффициентов' })
	priceOrigin: number;
}

@ObjectType()
export class OfferCalculated implements OfferCalculatedType {
	@Field(() => Number, { description: 'Идентификатор оффера (предложения)' })
	id: number;

	@Field(() => Number, { description: 'Идентификатор товара' })
	productId: number;

	@Field(() => String, { nullable: true, description: 'Наименование товара' })
	name?: string | null;

	@Field(() => String, { description: 'Код бренда товара' })
	brand: string;

	@Field(() => Number, {
		nullable: true,
		description: 'Идентификатор кросс-группы товара (для аналогов)',
	})
	crossGroupId?: number;

	@Field(() => Number, { description: 'Остаток товара на складе' })
	rest: number;

	@Field(() => Boolean, {
		description:
			'Признак, что товар доступен к продаже (актуален, есть в наличии, склад активен)',
	})
	inSale: boolean;

	@Field(() => Boolean, {
		nullable: true,
		description: 'Признак актуальности цены товара',
	})
	isActual?: boolean;

	@Field(() => ItemModel, {
		nullable: true,
		description: 'Информация о товаре в корзине пользователя (если есть)',
	})
	basketItem?: ItemModel;

	@Field(() => Number, {
		nullable: true,
		description: 'Количество бонусных баллов, начисляемых за покупку (если применимо)',
	})
	loyaltyScope?: number;

	@Field(() => OfferCalculatedDelivery, {
		description: 'Информация о сроках и стоимости доставки',
	})
	delivery: OfferCalculatedDelivery;

	@Field(() => OfferCalculatedPricelist, {
		description: 'Информация о прайс-листе (складе), откуда предлагается товар',
	})
	pricelist: OfferCalculatedPricelist;

	@Field(() => OfferCalculatedPrices, {
		description: 'Информация о ценах (итоговая, спеццена, конкуренты, исходная)',
	})
	prices: OfferCalculatedPrices;

	@Field(() => Number, {
		nullable: true,
		description: 'Кратность продажи (минимальное количество для заказа)',
	})
	multyQty?: number;

	@Field(() => String, { nullable: true, description: 'Вес товара (если указан)' })
	weight?: string;

	@Field(() => OfferCalculatedDimensions, {
		nullable: true,
		description: 'Габариты товара (из карточки продукта, product.dimensions)',
	})
	dimensions?: OfferCalculatedDimensions | null;

	@Field(() => String, { nullable: true, description: 'OEM-номер товара (если указан)' })
	oem?: string;

	@Field(() => Number, { nullable: true, description: 'Идентификатор пробоя если есть' })
	hitId?: number;

	/** Признак наличия товара (productId) в каталогах (catalog). Резолвится через FieldResolver. */
	@Field(() => Boolean, { nullable: true })
	inCatalogs?: boolean;
}
