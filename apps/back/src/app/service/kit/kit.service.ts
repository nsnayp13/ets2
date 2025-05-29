import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { KitEntity } from './kit.entity';
import { KitMainEntity } from './kit-main.entity';
import { ProductEntity } from '../product/product.entity';

@Injectable()
export class KitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(KitEntity) private kitRepo: EntityRepository<KitEntity>,
		@InjectRepository(KitMainEntity) private kitMainRepo: EntityRepository<KitMainEntity>,
		private readonly orm: MikroORM,
	) {}

	// getKitsByProduct(product: ProductEntity, withCrossesKitMain = false) {
	// 	// для обычных пользаков найдем только вхождения, а для сотрудников кросы комплектов
	// 	if (withCrossesKitMain) {
	// 		return this.kitMainRepo.find(
	// 			{
	// 				product: {
	// 					crossGroup: {
	// 						products: {
	// 							kitsMain: {
	// 								$or: [{ product }, { parts: { product } }],
	// 								isVisible: true,
	// 							},
	// 						},
	// 					},
	// 				},
	// 			},
	// 			{ populate: ['parts.product', 'product'] },
	// 		);
	// 	}
	// 	return this.kitMainRepo.find(
	// 		{
	// 			$or: [{ product }, { parts: { product } }],
	// 			isVisible: true,
	// 		},
	// 		{ populate: ['parts.product', 'product'] },
	// 	);
	// }
}
