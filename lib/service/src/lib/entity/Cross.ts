import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { CrossStatus } from './CrossStatus';
import { Product } from './Product';
import { ProductGroup } from './ProductGroup';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'prdt' })
export class Cross {
	[OptionalProps]?: 'block' | 'dateCreate' | 'dateUpdate' | 'status' | 'verification';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Unique({ name: 'cross_ida_idx' })
	@Property({ nullable: true })
	idA?: number;

	@Property({ nullable: true })
	name?: string;

	@Property({ default: false })
	block: boolean = false;

	@ManyToOne({ entity: () => UserEntity, nullable: true })
	user?: UserEntity;

	@Property({ defaultRaw: '(now())::timestamp without time zone' })
	dateCreate!: Date;

	@Property({ defaultRaw: '(now())::timestamp without time zone' })
	dateUpdate!: Date;

	@Property({ default: false })
	verification: boolean = false;

	@ManyToOne({ entity: () => UserEntity, fieldName: 'user_id_editable', nullable: true })
	userIdEditable?: UserEntity;

	@ManyToOne({ entity: () => CrossStatus, defaultRaw: '0' })
	status!: CrossStatus;

	@ManyToOne({ entity: () => Product, nullable: true, index: 'cross_idx' })
	genericProduct?: Product;

	@ManyToOne({ entity: () => ProductGroup, nullable: true })
	productGroup?: ProductGroup;
}
