import { Collection, Entity, ManyToOne, OneToMany, OneToOne, Property } from '@mikro-orm/core';
import { KitEntity } from './kit.entity';
import { ProductEntity } from '../product/product.entity';

@Entity({ schema: 'prdt', tableName: 'kit_main' })
export class KitMainEntity {
	@OneToOne({ entity: () => ProductEntity, primary: true, fieldName: 'kit_id' })
	product!: ProductEntity;

	@Property({ default: true })
	isVisible = true;

	@OneToMany(() => KitEntity, item => item.kitMain)
	parts = new Collection<KitEntity>(this);
}
