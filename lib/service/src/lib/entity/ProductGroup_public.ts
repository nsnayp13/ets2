import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ tableName: 'product_group' })
export class ProductGroup_Public {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => ProductGroup_Public, nullable: true })
	parent?: ProductGroup_Public;

	@Property({ length: 255 })
	groupName!: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ nullable: true })
	productCount?: number;

	@Property({ length: 150, nullable: true })
	imagePath?: string;

	@Property({ length: 255, nullable: true })
	groupNameEn?: string;

	@ManyToOne({ entity: () => ProductGroup_Public, nullable: true })
	top?: ProductGroup_Public;
}
