import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Brand } from './Brand';

@Entity({ schema: 'prdt' })
export class BrandOemRule {
	[OptionalProps]?: 'isActive';

	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => Brand })
	brandMain!: Brand;

	@Property({ length: 255 })
	rule!: string;

	@Property({ length: 255, nullable: true })
	description?: string;

	@Property({ default: false })
	isActive: boolean = false;
}
