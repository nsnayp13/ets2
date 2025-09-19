import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { BrandEntity } from './brand.entity';

@Entity({ schema: 'public', tableName: 'brand_1c' })
export class Brand1cEntity {
	@PrimaryKey()
	id!: number;

	@Property({ columnType: 'uuid', nullable: false, fieldName: 'idref_1c' })
	idref1c!: string;

	@Property({ length: 8, nullable: false, fieldName: 'code_1c' })
	code1c!: string;

	@Property({ length: 255, nullable: true, fieldName: 'name_1c' })
	name1c?: string | null;

	@Property({ nullable: false, default: false, fieldName: 'mark_del' })
	markDel = false;

	@Property({ columnType: 'bigint', nullable: false })
	version!: number;

	@Property({ columnType: 'bytea', nullable: false, fieldName: 'idref_1c_binary' })
	idref1cBinary!: Buffer;

	@OneToOne(() => BrandEntity, { nullable: true, fieldName: 'brand_id' })
	brand?: BrandEntity | null;
}
