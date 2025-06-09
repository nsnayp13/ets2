import { Args, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { AccountEntity } from '../account/account.entity';
import { KitService } from './kit.service';
import { Kit } from './kit.model';
import { ProductService } from '../product/product.service';
import { AccountCtx } from '../../decorators/context.decorator';

@Resolver(() => Kit)
@UseGuards(AuthGuard)
export class KitResolver {
	constructor(
		private readonly em: EntityManager,
		private kitService: KitService,
		private productService: ProductService,
	) {}

	@Query(() => [Kit])
	@CreateRequestContext()
	async kits(
		@AccountCtx() account: AccountEntity,
		@Args('productId') productId: number,
	): Promise<Kit[]> {
		const product = await this.productService.getRepo().findOne(productId);
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		return (await this.kitService.getKitWithStockType(product, account)).map(kit =>
			this.kitService.mapKitMainToKit(kit),
		);
	}
}
