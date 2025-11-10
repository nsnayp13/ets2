import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComplexReplaceEntity } from './complex-replace.entity';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { ComplexReplaceInterface } from './complex-replace.interface';
import { ProductStockService } from '../product/stock/product-stock.service';

@Injectable()
export class ComplexReplaceService {
	constructor(
		private em: EntityManager,
		private productStockService: ProductStockService,
	) {}

	mapComplexToModel(complex: ComplexReplaceEntity): ComplexReplaceInterface {
		return {
			id: complex.id,
			name: complex.name,
			products: {
				productsFrom: complex.complexProducts
					.filter(cp => cp.isSource === true)
					.map(cp => ({
						id: cp.product.id,
						oem: cp.product.oem,
						brand: cp.product.brand.code,
						name: cp.product.name,
						qty: cp.quantity,
						searchEnabled: cp.searchEnable,
						isSource: cp.isSource,
						stockType: cp.product.stockType,
					})),
				productsTo: complex.complexProducts
					.filter(cp => cp.isSource === false)
					.map(cp => ({
						id: cp.product.id,
						oem: cp.product.oem,
						brand: cp.product.brand.code,
						name: cp.product.name,
						qty: cp.quantity,
						searchEnabled: cp.searchEnable,
						isSource: cp.isSource,
						stockType: cp.product.stockType,
					})),
			},
			images: complex.complexImages.map(image => ({
				link: image.imagePath,
				description: `${complex.name}. ${complex.description}`,
			})),
			description: complex.description,
			userId: complex.user.id,
		};
	}

	async getWithStockType(
		product: ProductEntity,
		account: AccountEntity,
	): Promise<ComplexReplaceEntity[]> {
		const complexes = await this.getByProduct(product);

		if (complexes.length === 0) {
			return [];
		}

		const department = account.client?.department ?? account.branch;
		if (!department) {
			throw new Error('Account department not found');
		}

		await this.productStockService.updateProductsStockType(
			complexes.flatMap(complex => complex.complexProducts.map(cp => cp.product)),
			department.id,
		);

		return complexes;
	}

	getByProduct(product: ProductEntity): Promise<ComplexReplaceEntity[]> {
		return this.em.getRepository(ComplexReplaceEntity).find(
			{
				complexProducts: {
					searchEnable: true,
					product: {
						$or: [{ crossGroup: { products: { id: product.id } } }, { id: product.id }],
					},
				},
			},
			{ populate: ['complexProducts.product.brand', 'complexImages', 'user'] },
		);
	}
}
