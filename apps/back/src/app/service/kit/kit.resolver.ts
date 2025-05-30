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
import { ProductQb } from '../product/product.qb';

@Resolver(() => Kit)
@UseGuards(AuthGuard)
export class KitResolver {
	constructor(
		private readonly em: EntityManager,
		private kitService: KitService,
		private productService: ProductService,
		private kitQb: KitQb,
		private productQb: ProductQb,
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

		const kits = await this.kitService.getKitsByProduct(product, true);

		//await this.em.clear();

		const productIds = new Set<number>();

		kits.forEach(kit => {
			productIds.add(kit.product.id);
			kit.parts.map(i => {
				productIds.add(i.product.id);
			});
		});

		const products = await this.productQb
			.create()
			.filter({ ids: Array.from(productIds) })
			.withStockTypes(account.clientAccount.client.department.id).qb;

		kits.forEach(kit => {
			kit.product.stockType = products.find(p => p.id === kit.product.id).stockType;
			kit.parts.map(i => {
				i.product.stockType = products.find(p => p.id === i.product.id).stockType;
			});
		});

		// const kits = await this.kitQb
		// 	.create()
		// 	.filter(productId, [account.clientAccount.client.department.id])
		// 	.qb.getResult();

		return kits.map<Kit>(kit => ({
			id: kit.product.id,
			oem: kit.product.oem,
			brand: kit.product.brand.code,
			name: kit.product.name,
			groupId: kit.product.crossGroup.id,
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
