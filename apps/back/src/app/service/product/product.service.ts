import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository, FindOptions } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OfferEntity } from '../offer/offer.entity';
import { ProductEntity } from './product.entity';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';
import { DiscountBrandEntity } from '../entity/discount-brand.entity';
import { AccountEntity } from '../account/account.entity';
import { OfferQb } from '../offer/offer.qb';
import { ProductImageEntity } from './product-image.entity';

@Injectable()
export class ProductService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(ProductEntity) private productRepo: EntityRepository<ProductEntity>,
		@InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
		@InjectRepository(PartnerMapEntity)
		private partnerMapRepo: EntityRepository<PartnerMapEntity>,
		@InjectRepository(DiscountBrandEntity)
		private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
		@InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
		private offerQb: OfferQb,
	) {}

	getRepo() {
		return this.productRepo;
	}

	// async searchByOem(oem: string): Promise<ProductEntity[]> {
	// 	return this.productRepo.find(
	// 		{
	// 			oem: oem.replace(/[^\p{L}\p{N}]/gu, ''),
	// 			brand: { id: { $ne: 19010 }, treated: true, markDeletion: false },
	// 		},
	// 		{ populate: ['crossGroup'] },
	// 	);
	// }

	async getImages(product: ProductEntity): Promise<ProductImageEntity[]> {
		return this.em
			.getRepository(ProductImageEntity)
			.find({ product: { crossGroup: product.crossGroup } });
	}

	async offersActualByProduct(product: ProductEntity) {
		const crosses = await this.crosses(product);
		const qb = this.offerQb.filter({
			productIds: crosses.map(c => c.id),
			inSale: true,
		});
		qb.qb.select('id');
		return qb.qb.getResult();
	}

	async crosses(
		product: ProductEntity | number,
		options?: FindOptions<ProductEntity, never, 'id', never>,
	) {
		if (typeof product === 'number') {
			product = await this.productRepo.findOneOrFail(product);
		}
		if (product.crossGroup) {
			return this.productRepo.find({ crossGroup: { products: product } }, { ...options });
		}
		return this.productRepo.find({ crossGroup: { products: product } }, { ...options });
	}

	async reportOffersOur() {
		const res = await this.em.getConnection().execute(`select *
                                                       from offer_stock_mv`);

		return res.map((i, index) => {
			i.id = index + 1;
			i.departmentIds = i.department_ids.split(',').map((s: any) => s);
			i.department_ids = i.department_ids.split(',').map((s: any) => '+' + s + '+');

			return i;
		});
	}
}
