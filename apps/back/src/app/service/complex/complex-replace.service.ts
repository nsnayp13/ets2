import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ComplexReplaceEntity } from './complex-replace.entity';
import { ProductEntity } from '../product/product.entity';
import { ProductQb } from '../product/product.qb';
import { AccountEntity } from '../account/account.entity';
import { ComplexReplace } from './complex-replace.model';

@Injectable()
export class ComplexReplaceService {
	constructor(
		private em: EntityManager,
		private productQb: ProductQb,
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

		const products = await this.productQb
			.create()
			.filter({ ids: Array.from(productIds) })
			.withStockTypes(account.clientAccount.client.department.id).qb;

		complexes.forEach(complex =>
			complex.complexProducts.map(
				cp => (cp.product.stockType = products.find(p => p.id === cp.product.id).stockType),
			),
		);

		return complexes.map<ComplexReplace>(complex => ({
			id: complex.id,
			name: complex.name,
			description: complex.description,
			userId: complex.user.id,
			products: {
				productsFrom: complex.complexProducts.map(complexProduct => ({
					id: complexProduct.product.id,
					oem: complexProduct.product.oem,
					brand: complexProduct.product.brand.code,
					name: complexProduct.product.name,
					stockType: complexProduct.product.stockType,
					qty: complexProduct.quantity,
					searchEnabled: complexProduct.searchEnable,
					isSource: complexProduct.isSource,
				})),
				productsTo: complex.complexProducts.map(complexProduct => ({
					id: complexProduct.product.id,
					oem: complexProduct.product.oem,
					brand: complexProduct.product.brand.code,
					name: complexProduct.product.name,
					stockType: complexProduct.product.stockType,
					qty: complexProduct.quantity,
					searchEnabled: complexProduct.searchEnable,
					isSource: complexProduct.isSource,
				})),
			},
			images: complex.complexImages.map(image => ({
				link: image.imagePath,
				description: `${complex.name}. ${complex.description}`,
			})),
		}));
	}
}
