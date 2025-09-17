import { Entity, ManyToOne, OneToMany, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { PartnerEntity } from '../department/partner.entity';
import { Collection } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'warehouse' })
export class WarehouseEntity {
	@PrimaryKey({ columnType: 'smallint', type: 'int' })
	id!: number;

	@Unique()
	@Property({ length: 8, nullable: true, fieldName: 'code_1c' })
	code1c?: string;

	@Property({ length: 100, nullable: false })
	name!: string;

	@ManyToOne({
		entity: () => PartnerEntity,
		nullable: false,
		fieldName: 'department_id',
	})
	department!: PartnerEntity;

	@Property({ default: false, fieldName: 'is_transit' })
	isTransit = false;

	@ManyToOne({
		entity: () => WarehouseEntity,
		nullable: false,
		fieldName: 'parent_id',
	})
	parent!: WarehouseEntity;

	@Property({ default: false, fieldName: 'is_main' })
	isMain = false;

	@Property({ default: false, fieldName: 'is_sales' })
	isSales = false;

	@Unique()
	@Property({ nullable: true, fieldName: 'idref_1c' })
	idref1c?: string;

	get uuid(): string {
		return this.idref1c;
	}

	@ManyToOne({
		entity: () => WarehouseEntity,
		nullable: true,
		fieldName: 'main_id',
	})
	main?: WarehouseEntity;

	@Property({ length: 5, nullable: true, fieldName: 'short_name' })
	shortName?: string;

	@Property({ nullable: true, fieldName: 'idref_1c_binary' })
	idref1cBinary?: Buffer;

	@OneToMany(() => PartnerEntity, partner => partner.warehouse)
	partners = new Collection<PartnerEntity>(this);
}
