import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'prdt', tableName: 'multiplicity_sale_template' })
export class MultiplicitySaleTemplateEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255 })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
