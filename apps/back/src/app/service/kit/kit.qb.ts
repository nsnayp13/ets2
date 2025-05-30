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

	create(alias = 'k'): KitQb {
		this.qb = this.em.createQueryBuilder(KitMainEntity, alias);
		return this;
	}

	filter(id: number, departmentToIds?: number[]) {
		// const subQb = this.em
		// 	.createQueryBuilder(KitMainEntity, 'sk')
		// 	.leftJoin('sk.parts', 'sk_parts')
		// 	.leftJoin('sk_parts.product', 'sk_kit_product')
		// 	.where({ 'sk_kit_product.id': id })
		// 	.select('sk.kit_id');

		this.qb
			//.addSelect(['brand_k_m.id', 'brand_k_m.code'])
			.leftJoinAndSelect('k.parts', 'parts')
			.leftJoinAndSelect('k.product', 'kit_main_product')
			.leftJoinAndSelect('parts.product', 'kit_product')
			.leftJoinAndSelect('kit_product.brand', 'brand_k')
			.leftJoinAndSelect('kit_main_product.brand', 'brand_k_m')
			.where({ $or: [{ 'kit_product.id': id }, { 'kit_main_product.id': id }] });
		//.where({ 'kit_product.id': id });
		// .where({
		// 	'kit_main_product.id': {
		// 		$in: [
		// 			56353, 216930, 216925, 216920, 6169547001, 216926, 56281, 216827, 56349,
		// 			56350, 206694, 206612, 62634, 62635, 62640,
		// 		],
		// 	},
		// });
		//.where(raw(`kit_main_product.id in ( ${subQb.getKnexQuery()} ) `));

		const aliasProductQb = 'product_12220';
		const stockSubQuery = this.productQb
			.create(aliasProductQb)
			.withStockTypes(departmentToIds)
			.qb.where(`${aliasProductQb}.id = kit_main_product.id`); // важно: внешний product.id

		this.qb.addSelect(
			raw(`(select stock_type as "kit_main_product__stock_type"
		                       from (${stockSubQuery.getKnexQuery()})as x1) `),
		);

		const aliasProductQb2 = 'product_12221';
		const stockSubQuery2 = this.productQb
			.create(aliasProductQb2)
			.withStockTypes(departmentToIds)
			.qb.where(`${aliasProductQb2}.id = kit_product.id`); // важно: внешний product.id

		this.qb.addSelect(
			raw(`(select stock_type as "kit_product__stock_type"
		                       from (${stockSubQuery2.getKnexQuery()})as x2) `),
		);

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
