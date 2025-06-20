import { Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { DCurrency } from './DCurrency';
import { Price } from './Price';

@Entity({ schema: 'prdt' })
@Index({ name: 'key_price_id_price_load', properties: ['price', 'status'] })
export class PriceLoad {
	[OptionalProps]?: 'dtLoad';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Index({ name: 'price_load_idx' })
	@Property({ length: 6, defaultRaw: 'now()' })
	dtLoad!: Date;

	@ManyToOne({ entity: () => Price })
	price!: Price;

	@Property({ columnType: 'int8', nullable: true })
	priceLoadMainId?: string;

	@Property({ columnType: 'json', nullable: true })
	uploadParams?: any;

	@ManyToOne({ entity: () => DCurrency, fieldName: 'currency_id', nullable: true })
	currencyId?: DCurrency;

	@Property({ columnType: 'text', nullable: true })
	comment?: string;

	@Property({ nullable: true, default: 0 })
	status?: number = 0;

	@Property({ columnType: 'numeric', nullable: true })
	currencyValue?: string;

	@Property({ columnType: 'numeric', nullable: true })
	coef?: string;

	@Property({ columnType: 'numeric', nullable: true })
	coefAd?: string;

	@Property({ nullable: true })
	userId?: number;

	@Property({ columnType: 'numeric', nullable: true })
	rowQty?: string;
}
