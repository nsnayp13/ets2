import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ProductQb } from '../product.qb';
import { ProductStockInterface } from '../product-stock.interface';
import { ProductEntity } from '../product.entity';
import { StockType } from './stock-type.enum';

interface ProductWithStockType {
	id: number;
	stockType?: string;
}

@Injectable()
export class ProductStockService {
	constructor(
		private readonly em: EntityManager,
		private readonly productQb: ProductQb,
	) {}

	/**
	 * Получает stockType для списка продуктов
	 * @param productIds - массив ID продуктов
	 * @param departmentId - ID департамента
	 * @returns Promise<ProductStockModel[]>
	 */
	async getProductsWithStockType(
		productIds: number[],
		departmentId: number,
	): Promise<ProductStockInterface[]> {
		if (productIds.length === 0) {
			return [];
		}

		const products = await this.productQb
			.create()
			.filter({ ids: productIds })
			.withStockTypes(departmentId)
			.qb.getResult();

		return products.map<ProductStockInterface>(p => ({
			id: p.id,
			oem: p.oem,
			brand: p.brand.code,
			name: p.name,
			stockType: p.stockType,
		}));
	}

	/**
	 * Обновляет stockType для продуктов в переданном массиве
	 * @param products - массив продуктов, которым нужно обновить stockType
	 * @param departmentId - ID департамента
	 */
	async updateProductsStockType(products: ProductEntity[], departmentId: number): Promise<void> {
		if (products.length === 0) {
			return;
		}

		const productsWithStock = await this.getProductsWithStockType(
			products.map(p => p.id),
			departmentId,
		);

		products.forEach(product => {
			const productWithStock = productsWithStock.find(p => p.id === product.id);
			if (productWithStock) {
				product.stockType = productWithStock.stockType as StockType;
			}
		});

		// Изолированно отключаем отслеживание только для продуктов
		// чтобы избежать нежелательных UPDATE'ов в транзакциях
		// const unitOfWork = this.em.getUnitOfWork();
		// products.forEach(product => {
		// 	unitOfWork.unsetIdentity(product);
		// });
	}

	/**
	 * Обновляет stockType для всех продуктов в переданных массивах
	 * @param productsArrays - массивы продуктов, которым нужно обновить stockType
	 * @param departmentId - ID департамента
	 */
	async updateAllProductsStockType(
		productsArrays: ProductWithStockType[][],
		departmentId: number,
	): Promise<void> {
		const allProducts = productsArrays.flat();
		if (allProducts.length === 0) {
			return;
		}

		const productsWithStock = await this.getProductsWithStockType(
			allProducts.map(p => p.id),
			departmentId,
		);

		allProducts.forEach(product => {
			const productWithStock = productsWithStock.find(p => p.id === product.id);
			if (productWithStock) {
				product.stockType = productWithStock.stockType as StockType;
			}
		});

		// Изолированно отключаем отслеживание только для продуктов
		// чтобы избежать нежелательных UPDATE'ов в транзакциях
		// const unitOfWork = this.em.getUnitOfWork();
		// allProducts.forEach(product => {
		// 	unitOfWork.unsetIdentity(product);
		// });
	}
}
