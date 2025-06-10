import { Args, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { AlternativeService } from './alternative.service';
import { ProductService } from '../product/product.service';
import { Alternative } from './alternative.model';
import { AccountCtx } from '../../decorators/context.decorator';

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
		@AccountCtx() account: AccountEntity,
		@Args('productId') productId: number,
	): Promise<Alternative[]> {
		const product = await this.productService.getRepo().findOne(productId);
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		return (await this.alternativeService.getWithStockType(product, account)).map(p =>
			this.alternativeService.mapAlternativeToModel(p),
		);
	}
}
