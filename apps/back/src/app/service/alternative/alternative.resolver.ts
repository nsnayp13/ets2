import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { AlternativeService } from './alternative.service';
import { ProductService } from '../product/product.service';
import { Alternative } from './alternative.model';

@Resolver(() => Alternative)
@UseGuards(AuthGuard)
export class AlternativeResolver {
	constructor(
		private readonly em: EntityManager,
		private alternativeService: AlternativeService,
		private productService: ProductService,
	) {}

	@Query(() => [Alternative])
	@CreateRequestContext()
	async alternatives(
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('productId') productId: number,
	): Promise<Alternative[]> {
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

		return this.alternativeService.getWithStockType(product, account);
	}
}
