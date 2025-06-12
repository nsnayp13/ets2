import { Args, Query, Resolver } from '@nestjs/graphql';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity } from '../account/account.entity';
import { BasketService } from './basket.service';
import { BasketModel } from './basket.model';

@Resolver(() => BasketModel)
export class BasketResolver {
	constructor(private readonly basketService: BasketService) {}

	@Query(() => [BasketModel])
	async baskets(@AccountCtx() account: AccountEntity): Promise<BasketModel[]> {
		return this.basketService.findAllForAccount(account);
	}

	@Query(() => BasketModel, { nullable: true })
	async basket(
		@Args('id') id: number,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel | null> {
		return this.basketService.findOneForAccount(id, account);
	}
}
