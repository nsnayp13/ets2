import { EntityRepository } from '@mikro-orm/postgresql';
import { ProductEntity } from './product.entity';
import { ProductFilterType } from './product.types';

export class ProductRepository extends EntityRepository<ProductEntity> {
	/**
	 * Поиск продукта по ID
	 *
	 * @param id - ID продукта
	 * @returns Promise<ProductEntity | null> - Найденный продукт или null
	 */
	async findById(id: number): Promise<ProductEntity | null> {
		return this.findOne({ id });
	}

	/**
	 * Поиск продукта по OEM
	 *
	 * @param oem - OEM код продукта
	 * @returns Promise<ProductEntity | null> - Найденный продукт или null
	 */
	async findByOem(oem: string): Promise<ProductEntity | null> {
		return this.findOne({ oem });
	}

	/**
	 * Поиск продуктов по бренду
	 *
	 * @param brandId - ID бренда
	 * @returns Promise<ProductEntity[]> - Список продуктов
	 */
	async findByBrand(brandId: number): Promise<ProductEntity[]> {
		return this.find({ brand: { id: brandId } });
	}

	/**
	 * Поиск продуктов по типу
	 *
	 * @param productTypeId - ID типа продукта
	 * @returns Promise<ProductEntity[]> - Список продуктов
	 */
	async findByProductType(productTypeId: number): Promise<ProductEntity[]> {
		return this.find({ productType: { id: productTypeId } });
	}

	/**
	 * Поиск продуктов по группе
	 *
	 * @param groupId - ID группы
	 * @returns Promise<ProductEntity[]> - Список продуктов
	 */
	async findByGroup(groupId: number): Promise<ProductEntity[]> {
		return this.find({ groupId });
	}

	/**
	 * Фильтр продуктов согласно архитектурным правилам
	 * Возвращает ТОЛЬКО Entity[] БЕЗ populate связей
	 *
	 * @param filter - Фильтр для поиска продуктов
	 * @returns Promise<ProductEntity[]> - Список продуктов БЕЗ связей
	 */
	async filter(filter: ProductFilterType): Promise<ProductEntity[]> {
		const qb = this.createQueryBuilder('p');

		// Защита: если передан пустой массив ids, возвращаем пустой результат
		if (filter.ids && filter.ids.length === 0) {
			return [];
		}

		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		if (filter.oem) {
			qb.andWhere({ oem: filter.oem });
		}

		if (filter.oemSearch) {
			qb.andWhere({ oem: { $like: `${filter.oemSearch}%` } });
		}

		if (filter.nameSearch) {
			qb.andWhere({ name: { $like: `%${filter.nameSearch}%` } });
		}

		if (filter.brand) {
			qb.innerJoin('p.brand', 'b');
			qb.andWhere({ 'b.name': filter.brand });
		}

		if (filter.brandIds && filter.brandIds.length > 0) {
			qb.andWhere({ brand: { id: { $in: filter.brandIds } } });
		}

		if (filter.typeIds && filter.typeIds.length > 0) {
			qb.andWhere({ productType: { id: { $in: filter.typeIds } } });
		}

		if (filter.groupIds && filter.groupIds.length > 0) {
			qb.andWhere({ groupId: { $in: filter.groupIds } });
		}

		if (filter.crossGroupIds && filter.crossGroupIds.length > 0) {
			qb.andWhere({ crossGroup: { id: { $in: filter.crossGroupIds } } });
		}

		return qb.getResult();
	}
}
