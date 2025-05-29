import { Injectable } from '@nestjs/common';
import { EntityManager, LoadStrategy, QueryBuilder, raw } from '@mikro-orm/postgresql';
import { KitMainEntity } from './kit-main.entity';
import { ProductQb } from '../product/product.qb';

@Injectable()
export class KitQb {
	qb: QueryBuilder<KitMainEntity>;

	constructor(
		private readonly em: EntityManager,
		private readonly productQb: ProductQb,
	) {}

	create(): KitQb {
		this.qb = this.em.createQueryBuilder(KitMainEntity, 'k');
		return this;
	}

	filter(id: number, departmentToIds?: number[]) {
		this.qb

			.leftJoinAndSelect('k.parts', 'parts')
			.leftJoinAndSelect('parts.product', 'kit_product')
			.leftJoinAndSelect('k.product', 'kit_main_product')
			.leftJoinAndSelect('kit_main_product.kitsMain', 'kits_main')
			.leftJoinAndSelect('kits_main.product', 'kit_main_product2')
			// .addSelect([raw(`'PRODUCT_IN_STOCK' as "product__stock_type"`)])
			// .addSelect([raw(`'PRODUCT_IN_PARTNER' as "kit_product__stock_type"`)])
			.addSelect([
				raw(`'PRODUCT_IN_STOCK' as "kit_main_product2__stock_type"`),
				raw(`'PRODUCT_IN_PARTNER' as "kit_product__stock_type"`),
			])
			.where({ product: { id } });
		// .leftJoinAndSelect('parts.kitMain', 'kit_main')
		// .leftJoinAndSelect('kit_main.product', 'kit_main_product')
		// .leftJoinAndSelect('parts.product', 'kit_product');

		//.andWhere('kit_main_product.id = product_k.id');
		// .populate([{ field: 'parts' }]);

		// const aliasProductQb = 'product_12220';
		// const stockSubQuery = this.productQb
		// 	.create(aliasProductQb)
		// 	.withStockTypes(departmentToIds)
		// 	.qb.where(`${aliasProductQb}.id = product_k.id`); // важно: внешний product.id

		//
		// const aliasProductQb2 = 'product2';
		// const stockSubQuery2 = this.productQb
		// 	.create(aliasProductQb2)
		// 	.withStockTypes(departmentToIds)
		// 	.qb.where(`${aliasProductQb2}.id = kit_product.id`); // важно: внешний product.id
		//
		// this.qb.addSelect(
		// 	raw(`(select stock_type as "kit_product__stock_type"
		//                        from (${stockSubQuery2.getKnexQuery()})as x2) `),
		// );

		return this;
	}

	// withProductAndStock(): KitQb {
	// 	this.qb.leftJoinAndSelect('k.product', 'product_k');
	// 	// this.qb.leftJoinAndSelect('product.brand', 'brand');
	// 	// this.qb.leftJoinAndSelect('product.crossGroup', 'cg');
	//
	// 	// Добавляем stock_type подзапрос для основного продукта
	// }

	withPartsAndStock(departmentToIds?: number[]): KitQb {
		this.qb.leftJoinAndSelect('k.parts', 'parts');
		this.qb.leftJoinAndSelect('parts.product', 'partProduct');

		// Добавляем stock_type подзапрос для каждой part.product
		const partStockSubQuery = this.productQb
			.create()
			.filter({ ids: [1778] })
			.withStockTypes(departmentToIds)
			.qb.where('p.id = partProduct.id');

		this.qb.addSelect(raw(`(${partStockSubQuery.getKnexQuery()}) as part_product_stock_type`));

		return this;
	}

	filterVisible(): KitQb {
		this.qb.andWhere({ isVisible: true });
		return this;
	}
}
