import { Entity, ManyToOne, OptionalProps, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { KitMainEntity } from './kit-main.entity';
import { KitRepository } from './kit.repository';

@Entity({ schema: 'prdt', tableName: 'kit', repository: () => KitRepository })
export class KitEntity {
	[OptionalProps]?: 'dc' | 'qnt';

	@ManyToOne({
		entity: () => KitMainEntity,
		fieldName: 'kit_id',
		primary: true,
	})
	kitMain!: KitMainEntity;

	@ManyToOne({
		entity: () => ProductEntity,
		primary: true,
		fieldName: 'part_id',
	})
	product!: ProductEntity;

	@Property({ columnType: 'int2', default: 1 })
	qnt = 1;

	@Property({ length: 6, defaultRaw: 'now()' })
	dc!: Date;
}
