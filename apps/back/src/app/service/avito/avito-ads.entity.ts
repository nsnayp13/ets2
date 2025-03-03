import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../testEntity/product.entity';
import { AvitoLocationsEntity } from './avito-locations.entity';

@Entity({ tableName: 'avito_ads' })
export class AvitoAdsEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => ProductEntity, nullable: false })
	product: ProductEntity;

	@ManyToOne({ entity: () => AvitoLocationsEntity, nullable: false })
	location: AvitoLocationsEntity;

	@Property({ columnType: 'int8' })
	avitoId: number | null;

	@Property({ columnType: 'boolean', nullable: false })
	active: boolean;

	@Property({ columnType: 'int' })
	price: number;

	// @PrimaryKey({ columnType: 'text' })
	// status: string;
}
