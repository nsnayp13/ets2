import { Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DiscountRepository } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { DiscountOutput } from './discount.output';
import { DiscountOutputMapper } from './discount-output.mapper';

@Resolver(() => DiscountOutput)
@UseGuards(AuthGuard)
export class DiscountResolver {
	constructor(
		private readonly discountRepository: DiscountRepository,
		private readonly discountOutputMapper: DiscountOutputMapper,
	) {}

	@Query(() => [DiscountOutput])
	async discounts(): Promise<DiscountOutput[]> {
		const entities = await this.discountRepository.findAll();
		return entities.map(entity => this.discountOutputMapper.entityToOutput(entity));
	}
}
