import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductSearch } from './product-search.model';
import { UserService } from '../user/user.service';
import { AccountEntity } from '../entity/account.entity';
import { ClientService } from '../client/client.service';
import { OfferService } from '../offer/offer.service';

@Resolver(() => ProductSearch)
@UseGuards(AuthGuard)
export class ProductResolver {
	constructor(
		private readonly em: EntityManager,
		private productService: ProductService,
		private userService: UserService,
		private clientService: ClientService,
		private offerService: OfferService,
	) {}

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
			const offers = await this.offerService.filter({ productIds: [product.id] });
			const offersCalculated = await this.offerService.getCalculatedOffers(offers, account);

			res.push({
				crossInStock: offersCalculated.find(
					i =>
						i.inSale &&
						i.rest > 0 &&
						i.priceCalculated > 0 &&
						i.productId !== product.id &&
						i.srok === 0,
				)
					? true
					: false,
				crossInPartner: offersCalculated.find(
					i =>
						i.inSale &&
						i.rest > 0 &&
						i.priceCalculated > 0 &&
						i.productId !== product.id &&
						i.srok > 0,
				)
					? true
					: false,
				productInStock: offersCalculated.find(
					i =>
						i.inSale &&
						i.rest > 0 &&
						i.priceCalculated > 0 &&
						i.productId === product.id &&
						i.srok === 0,
				)
					? true
					: false,
				productInPartner: offersCalculated.find(
					i =>
						i.inSale &&
						i.rest > 0 &&
						i.priceCalculated > 0 &&
						i.productId === product.id &&
						i.srok > 0,
				)
					? true
					: false,
				brand: product.brand.code,
				// department: 0,
				hitKey: 'Qwe123',
				hitId: 123,
				id: product.id,
				name: product.name,
				oem: product.oem,
				total: offersCalculated.length,
			});
		}

		return res;
	}
}
