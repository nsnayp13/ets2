import { Entity, OneToOne } from '@mikro-orm/core';
import { HitEntity } from '../hit/hit.entity';
import { CatalogLevelEntity } from '../catalog/catalog-level.entity';

@Entity({ schema: 'hstry', tableName: 'hit_catalog' })
export class HitCatalogEntity {
	@OneToOne({ entity: () => HitEntity, primary: true, fieldName: 'hit_id' })
	hit!: HitEntity;

	@OneToOne({ entity: () => CatalogLevelEntity, fieldName: 'catalog_level_id', nullable: true })
	catalogLevel?: CatalogLevelEntity | null;
}
