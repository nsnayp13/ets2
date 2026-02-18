import { Injectable } from '@nestjs/common';
import { EntityManager, QBFilterQuery, QueryBuilder, raw } from '@mikro-orm/postgresql';
import { ProductEntity } from './product.entity';
import { OfferQb } from '../offer/offer.qb';
import { StockType } from './stock/stock-type.enum';

@Injectable()
export class ProductQb {
	qb: QueryBuilder<ProductEntity>;
	alias = 'p';

	constructor(
		private readonly em: EntityManager,
		private offerQb: OfferQb,
	) {}

	create(alias = 'p') {
		this.alias = alias;
		this.qb = this.em.createQueryBuilder(ProductEntity, this.alias);
		return this;
	}

	filterOem(oem: string) {
		this.qb.andWhere({
			oem: oem.replace(/[^\p{L}\p{N}]/gu, ''),
			//brand: { id: { $ne: 19010 }, treated: true, markDeletion: false },
		});
		return this;
	}

	filter(filter: { ids?: number[] }): ProductQb {
		const where: QBFilterQuery<ProductEntity> = {} as QBFilterQuery<ProductEntity>;
		if (filter.ids && filter.ids.length > 0) {
			where.id = { $in: filter.ids };
		}
		this.qb.where({ ...where });
		return this;
	}

	filterActiveBrand(): ProductQb {
		this.qb.andWhere({
			brand: { id: { $ne: 19010 }, treated: true, markDeletion: false },
		});
		return this;
	}

	/** Как в siteapi findByOem: только бренды, у которых id = main_id (основной бренд, не подбренд). Вызывать после withBrand(). */
	filterMainBrandOnly(): ProductQb {
		this.qb.andWhere(raw('brand.main_id = brand.id'));
		return this;
	}

	/** Как в siteapi findByOem: товары не помечены на удаление (product.makeDel = false). */
	filterProductNotMakeDel(): ProductQb {
		this.qb.andWhere(raw(`${this.alias}.make_del = false`));
		return this;
	}

	filterBrand(brandCode: string): ProductQb {
		this.qb.andWhere({
			brand: { code: brandCode },
		});
		return this;
	}

	withBrand(): ProductQb {
		this.qb.leftJoinAndSelect(`${this.alias}.brand`, 'brand');
		return this;
	}

	withStockTypes(departmentToId?: number): ProductQb {
		// Подзапрос для товаров в наличии (inStock)
		const inStockSubQuery = this.offerQb
			.create()
			.filter({ inStock: true, departmentToId: departmentToId, inSale: true })
			.qb.select(raw('1'))
			.andWhere(`o.product_id = ${this.alias}.id`)
			.limit(1);

		const inPartnerSubQuery = this.offerQb
			.create()
			.filter({ inPartner: true, departmentToId: departmentToId, inSale: true })
			.qb.select(raw('1'))
			.andWhere(`o.product_id = ${this.alias}.id`)
			.limit(1);

		const groupInStockSubQuery = this.offerQb
			.create()
			.filter({
				inStock: true,
				departmentToId: departmentToId,
				inSale: true,
			})
			.qb.select(raw('1'))
			.join('o.product', 'p12') // обязательно alias, чтобы не путать с внешним p
			.join('p12.crossGroup', 'cg12')
			.andWhere(`cg12.id = ${this.alias}.cross_group_id`) // взять crossGroup текущего товара
			.andWhere(`p12.id != ${this.alias}.id`) // исключить текущий товар
			//.count();
			.limit(1);

		const groupInPartnerSubQuery = this.offerQb
			.create()
			.filter({
				inPartner: true,
				departmentToId: departmentToId,
				inSale: true,
			})
			.qb.select(raw('1'))
			.join('o.product', 'p12') // обязательно alias, чтобы не путать с внешним p
			.join('p12.crossGroup', 'cg12')
			.andWhere(`cg12.id = ${this.alias}.cross_group_id`) // взять crossGroup текущего товара
			.andWhere(`p12.id != ${this.alias}.id`) // исключить текущий товар
			.limit(1);

		// Добавляем CASE выражение как виртуальное поле
		this.qb.addSelect(`${this.alias}.*`);
		this.qb.addSelect(
			raw(`CASE

        WHEN EXISTS(${inStockSubQuery.getKnexQuery()}) THEN '${StockType.PRODUCT_IN_STOCK}'
        WHEN EXISTS(${inPartnerSubQuery.getKnexQuery()}) THEN '${StockType.PRODUCT_IN_PARTNER}'
        WHEN EXISTS(${groupInStockSubQuery.getKnexQuery()}) THEN '${StockType.CROSS_IN_STOCK}'
        WHEN EXISTS(${groupInPartnerSubQuery.getKnexQuery()}) THEN '${StockType.CROSS_IN_PARTNER}'
        ELSE '${StockType.NO_ONE}'
      END as stock_type`),
		);

		return this;
	}
}
