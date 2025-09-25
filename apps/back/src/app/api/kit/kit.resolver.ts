import { Args, Query, Resolver } from '@nestjs/graphql';
import { AccountEntity, KitService, ProductService } from '@ets/service';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx } from '../../decorators/context.decorator';
import { Kit } from './model/kit.model';

@Resolver(() => Kit)
@UseGuards(AuthGuard)
export class KitResolver {
	constructor(
		private kitService: KitService,
		private productService: ProductService,
	) {}

	@Query(() => [Kit])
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
