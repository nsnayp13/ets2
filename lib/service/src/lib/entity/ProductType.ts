import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { ProductView } from './ProductView';

@Entity({ schema: 'prdt' })
export class ProductType {
	[OptionalProps]?: 'syncProduct';

	@PrimaryKey({ columnType: 'int2' })
	id!: number;

	@Property({ length: 100 })
	name!: string;

	@Property({ nullable: true })
	description?: string;

	@Unique({ name: 'product_type_code_1c_key' })
	@Property({ fieldName: 'code_1c', length: 10 })
	code1c!: string;

	@ManyToOne({ entity: () => ProductView })
	productView!: ProductView;

	@Unique({ name: 'product_type_idref_1c_key' })
	@Property({ fieldName: 'idref_1c', columnType: 'uuid' })
	idref1c!: string;

	@Property({ default: true })
	syncProduct: boolean = true;
}
