import { EntityRepository } from '@mikro-orm/postgresql';
import { ProductEntity } from './product.entity';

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
}
