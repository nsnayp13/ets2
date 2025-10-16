import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { MultiplicitySaleTemplateRepository } from './multiplicity-sale-template.repository';

@Entity({
	schema: 'prdt',
	tableName: 'multiplicity_sale_template',
	repository: () => MultiplicitySaleTemplateRepository,
})
export class MultiplicitySaleTemplateEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255 })
	name!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
