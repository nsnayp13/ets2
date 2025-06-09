import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComplexReplaceEntity } from './complex-replace.entity';
import { ProductEntity } from '../product/product.entity';
import { AccountEntity } from '../account/account.entity';
import { ComplexReplace } from './complex-replace.model';
import { ProductStockService } from '../product/product-stock.service';

@Injectable()
export class ComplexReplaceService {
	constructor(
		private em: EntityManager,
		private productStockService: ProductStockService,
	) {}

	async getWithStockType(
		product: ProductEntity,
		account: AccountEntity,
	): Promise<ComplexReplace[]> {
		const complexes = await this.em
			.getRepository(ComplexReplaceEntity)
			.find(
				{ complexProducts: { product: { crossGroup: { id: product.id } } } },
				{ populate: ['complexProducts.product.brand', 'complexImages', 'user'] },
			);

		if (complexes.length === 0) {
			return [];
		}

		const productIds = new Set<number>();
		complexes.map(complex => complex.complexProducts.map(cp => productIds.add(cp.product.id)));

		await this.productStockService.updateProductsStockType(
			complexes.flatMap(complex => complex.complexProducts.map(cp => cp.product)),
			account.clientAccount.client.department.id,
		);

		return complexes.map<ComplexReplace>(complex => ({
			id: complex.id,
			name: complex.name,
			products: {
				productsFrom: complex.complexProducts.map(cp => ({
					id: cp.product.id,
					oem: cp.product.oem,
					brand: cp.product.brand.code,
					name: cp.product.name,
					qty: cp.quantity,
					searchEnabled: cp.searchEnable,
					isSource: cp.isSource,
					stockType: cp.product.stockType,
				})),
				productsTo: complex.complexProducts.map(cp => ({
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
		}));
	}
}
