import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { KitService } from './kit.service';
import { Kit } from './kit.model';
import { ProductService } from '../product/product.service';
import { KitQb } from './kit.qb';

@Resolver(() => Kit)
@UseGuards(AuthGuard)
export class KitResolver {
	constructor(
		private readonly em: EntityManager,
		private kitService: KitService,
		private productService: ProductService,
		private kitQb: KitQb,
	) {}

	@Query(() => [Kit])
	@CreateRequestContext()
	async kits(
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('productId') productId: number,
	): Promise<Kit[]> {
		const account = await this.em
			.getRepository(AccountEntity)
			.findOne(ctx.req.user.id, { populate: ['clientAccount.client.department'] });
		if (!account) {
			throw new NotFoundException(`Account with id ${ctx.req.user.id} not found`);
		}
		const product = await this.productService.getRepo().findOne(productId);
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		const kits = await this.kitQb
			.create()
			.filter(productId, [account.clientAccount.client.department.id])
			.qb.getResult();

		console.log(kits);

		console.log(kits[0].product.stockType, kits[0].parts[0].product.stockType);

		return kits.map<Kit>(kit => ({
			id: kit.product.id,
			oem: kit.product.oem,
			brand: kit.product.brand.code,
			name: kit.product.name,
			stockType: kit.product.stockType,
			items: kit.parts.map(item => ({
				id: item.product.id,
				oem: item.product.oem,
				brand: item.product.brand.code,
				name: item.product.name,
				qty: item.qnt,
				stockType: item.product.stockType,
			})),
		}));
	}
}
