import { Entity, ManyToOne, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Brand1cEntity } from './brand-1c.entity';
import { BrandRepository } from './brand.repository';

@Entity({ schema: 'prdt', tableName: 'brand', repository: () => BrandRepository })
export class BrandEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate!: Date;

	@Property({ length: 100, nullable: false })
	code: string;

	@Property({ length: 150, nullable: false })
	name: string;

	@ManyToOne({ entity: () => BrandEntity, nullable: false, fieldName: 'main_id' })
	mainBrand: BrandEntity;

	//
	// @Property({fieldName: 'code_1c', length: 8, nullable: true})
	// code1c?: string;

	// @Property({length: 100, nullable: true})
	// shortName?: string;

	// @Property({default: false})
	// directContract: boolean = false;

	@Property({ default: false })
	treated = false;

	@Property({ default: false, nullable: false })
	markDeletion = false;

	@OneToOne(() => Brand1cEntity, brand1c => brand1c.brand, { nullable: true })
	brand1c?: Brand1cEntity | null;

	// @ManyToOne({
	//   entity: () => UserEntity,
	//
	//
	//   nullable: true,
	//   index: 'brand_idx2',
	//   ref: true,
	// })
	// user?: Ref<UserEntity>;
}
