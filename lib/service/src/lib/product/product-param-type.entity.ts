import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt', tableName: 'product_param_type' })
export class ProductParamTypeEntity {
	@PrimaryKey({ type: 'int' })
	id!: number;

	@Property({ length: 255, nullable: true })
	name?: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ fieldName: 'display_on_site', default: false, nullable: false })
	displayOnSite = false;
}
