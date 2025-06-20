import { Entity, OneToOne, Property } from '@mikro-orm/core';

import { ProductEntity } from '../../../../../apps/back/src/app/service/product/product.entity';

@Entity({ schema: 'public' })
export class ProductShortName {
	@OneToOne(() => ProductEntity, { primary: true, type: 'bigint', nullable: false })
	product: ProductEntity;

	@Property({ length: 150, nullable: false })
	name: string;
}
