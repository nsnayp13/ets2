import { Args, Context, Field, GraphQLISODateTime, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductSearch } from './product-search.model';
import { AccountEntity } from '../entity/account.entity';
import { OfferService } from '../offer/offer.service';
import { ProductHitHistory } from './product-hit-history.model';
import { HitService } from '../hit/hit.service';

@Resolver(() => ProductSearch)
@UseGuards(AuthGuard)
export class ProductResolver {
	constructor(
		private readonly em: EntityManager,
		private productService: ProductService,
		private offerService: OfferService,
		private hitService: HitService,
	) {}

	@Query(() => [ProductHitHistory])
	@CreateRequestContext()
	async productHitHistory(
		@Context() ctx: { req: { user: { email: string; id: number } } },
	): Promise<ProductHitHistory[]> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id);
		const hits = await this.hitService.getRepo().find(
			{ account, product: { $ne: null } },
			{
				limit: 10,
				orderBy: { id: 'desc' },
				populate: ['product.brand'],
			},
		);
		return hits.map<ProductHitHistory>(hit => ({
			id: hit.id,
			name: hit.product.name,
			brand: hit.product.brand.code,
			oem: hit.product.oem,
			productId: hit.product.id,
			dateCreate: hit.dateCreate,
		}));
	}

	@Query(() => [ProductSearch])
	@CreateRequestContext()
	async productSearch(
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('query') query: string,
	): Promise<ProductSearch[]> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id, {
			populate: ['clientAccount.client.department', 'clientAccount.client.responsible'],
		});

		if (!account) {
			throw new NotFoundException(`Account with id ${account.id} not found`);
		}

		const productsByOem = await this.productService.searchByOem(query);
		//const accountDepartment = this.clientService.getDepartmentByAccount(account);

		const res: ProductSearch[] = [];

		for await (const product of productsByOem) {
			res.push({
				productInStock:
					(
						await this.offerService.filterIds({
							productIds: [product.id],
							inSale: true,
							departmentToIds: [account.clientAccount.client.department.id],
							inStock: true,
						})
					).length > 0,
				productInPartner:
					(
						await this.offerService.filterIds({
							productIds: [product.id],
							inSale: true,
							departmentToIds: [account.clientAccount.client.department.id],
							inPartner: true,
						})
					).length > 0,
				crossInStock:
					product.crossGroup?.id &&
					(
						await this.offerService.filterIds({
							excludeProductIds: [product.id],
							crossGroupId: product.crossGroup?.id,
							inSale: true,
							departmentToIds: [account.clientAccount.client.department.id],
							inStock: true,
						})
					).length > 0
						? true
						: false,
				crossInPartner:
					product.crossGroup?.id &&
					(
						await this.offerService.filterIds({
							excludeProductIds: [product.id],
							crossGroupId: product.crossGroup?.id,
							inSale: true,
							departmentToIds: [account.clientAccount.client.department.id],
							inPartner: true,
						})
					).length > 0
						? true
						: false,
				// productInStock: offersCalculated.find(
				// 	i =>
				// 		i.inSale &&
				// 		i.rest > 0 &&
				// 		i.priceCalculated > 0 &&
				// 		i.productId === product.id &&
				// 		i.srok === 0,
				// )
				// 	? true
				// 	: false,
				// productInPartner: offersCalculated.find(
				// 	i =>
				// 		i.inSale &&
				// 		i.rest > 0 &&
				// 		i.priceCalculated > 0 &&
				// 		i.productId === product.id &&
				// 		i.srok > 0,
				// )
				// 	? true
				// 	: false,
				brand: product.brand.code,
				// department: 0,
				hitKey: 'Qwe123',
				hitId: 123,
				id: product.id,
				name: product.name,
				oem: product.oem,
				total: (
					await this.offerService.filterIds({
						productIds: [product.id],
						inSale: true,
					})
				).length,
			});
		}

		return res;
	}
}
