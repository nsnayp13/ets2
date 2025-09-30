import { Collection, Entity, OneToMany, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { WarehouseEntity } from '../alfa-avto/warehouse.entity';

// import { Price } from './Price';

@Entity({ schema: 'partner', tableName: 'partner' })
export class PartnerEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 300, nullable: true })
	title?: string;

	// @Property({fieldName: 'c1_id', length: 25, nullable: true})
	// c1Id?: string;

	@Property({ length: 255, nullable: true })
	address?: string;

	@Property({ length: 255, nullable: true })
	workTime?: string;

	@Property({ length: 255, nullable: true })
	telephone?: string;

	@Property({ length: 255, nullable: true })
	email?: string;

	@Property({ nullable: true })
	map?: string;

	@Property({ nullable: true })
	timezone?: number;

	@ManyToOne({ entity: () => PriceListEntity, nullable: true })
	localPrice?: PriceListEntity;

	@Property({ length: 8, nullable: true })
	warehouseCode?: string;

	@Property({ length: 255, nullable: true })
	shortName?: string;

	@OneToMany(() => PartnerMapEntity, map => map.from)
	isFrom = new Collection<PartnerMapEntity>(this);

	@OneToMany(() => PartnerMapEntity, map => map.to)
	isTo = new Collection<PartnerMapEntity>(this);

	@ManyToOne({ entity: () => WarehouseEntity, nullable: true })
	warehouse?: WarehouseEntity;

	@Property({ length: 100, nullable: true, fieldName: 'idref_1c', columnType: 'uuid' })
	uid1c: string | null;

	@Property({ nullable: true })
	linkYaMap?: string;

	@Property({ nullable: true })
	linkYaNavi?: string;
}
