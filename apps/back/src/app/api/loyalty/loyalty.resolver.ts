import { Query, Resolver, Args, Int, Mutation, ResolveField, Parent } from '@nestjs/graphql';
import { LoyaltyRepository, LoyaltyService } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { LoyaltyOutput } from './model/loyalty.output';
import { LoyaltyFilterInput } from './model/loyalty-filter.input';
import { LoyaltyCreateInput } from './model/loyalty-create.input';
import { LoyaltyUpdateInput } from './model/loyalty-update.input';
import { LoyaltyOutputMapper } from './mappers/loyalty-output.mapper';
import { LoyaltyBrandRateOutput } from './model/loyalty-brand-rate.output';
import { LoyaltyBrandRateOutputMapper } from './mappers/loyalty-brand-rate-output.mapper';
import { LoyaltyBrandRateDataLoader } from './loaders/loyalty-brand-rate.loader';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver(() => LoyaltyOutput)
@UseGuards(AuthGuard)
export class LoyaltyResolver {
	constructor(
		private readonly loyaltyRepository: LoyaltyRepository,
		private readonly loyaltyService: LoyaltyService,
		private readonly loyaltyOutputMapper: LoyaltyOutputMapper,
		private readonly loyaltyBrandRateOutputMapper: LoyaltyBrandRateOutputMapper,
		private readonly loyaltyBrandRateDataLoader: LoyaltyBrandRateDataLoader,
		private readonly em: EntityManager,
	) {}

	@Query(() => [LoyaltyOutput], {
		name: 'loyalties',
		description: 'Получение списка лояльностей с фильтрацией',
	})
	async loyalties(
		@Args('filter', { type: () => LoyaltyFilterInput, nullable: true })
		filter?: LoyaltyFilterInput,
	): Promise<LoyaltyOutput[]> {
		const entities = await this.loyaltyRepository.filter(filter || {});
		return entities.map(entity => this.loyaltyOutputMapper.entityToOutput(entity));
	}

	@Query(() => LoyaltyOutput, { nullable: true })
	async loyalty(@Args('id', { type: () => Int }) id: number): Promise<LoyaltyOutput | null> {
		return (await this.loyalties({ ids: [id] }))[0] || null;
	}

	@Mutation(() => LoyaltyOutput)
	async createLoyalty(@Args('input') input: LoyaltyCreateInput): Promise<LoyaltyOutput> {
		const entity = await this.loyaltyService.create(input);
		return this.loyaltyOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => LoyaltyOutput)
	async updateLoyalty(@Args('input') input: LoyaltyUpdateInput): Promise<LoyaltyOutput> {
		const entity = await this.loyaltyService.update(input.id, input);
		return this.loyaltyOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => Boolean)
	async deleteLoyalty(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		return this.loyaltyService.delete(id);
	}

	@ResolveField(() => [LoyaltyBrandRateOutput], { nullable: true })
	async brandRates(@Parent() loyalty: LoyaltyOutput): Promise<LoyaltyBrandRateOutput[]> {
		const brandRateEntities = await this.loyaltyBrandRateDataLoader
			.brandRatesByLoyalty()
			.load(loyalty.id);
		// Передаем loyaltyId из ключа, чтобы избежать запроса к БД через Reference
		return brandRateEntities.map(entity =>
			this.loyaltyBrandRateOutputMapper.entityToOutput(entity, loyalty.id),
		);
	}
}
