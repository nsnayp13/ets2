import { Query, Resolver, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { BrandRepository } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { BrandOutput } from './brand.output';
import { BrandOutputMapper } from './brand-output.mapper';
import { BrandFilterInput } from './model/brand-filter.input';

@Resolver(() => BrandOutput)
@UseGuards(AuthGuard)
export class BrandResolver {
	constructor(
		private readonly brandRepository: BrandRepository,
		private readonly brandOutputMapper: BrandOutputMapper,
	) {}

	@Query(() => [BrandOutput])
	async brands(
		@Args('filter', { type: () => BrandFilterInput, nullable: true })
		filter?: BrandFilterInput,
	): Promise<BrandOutput[]> {
		const qb = this.brandRepository.createQueryBuilder('b');

		if (filter?.code) {
			qb.andWhere({ code: { $like: `%${filter.code}%` } });
		}

		if (filter?.name) {
			qb.andWhere({ name: { $like: `%${filter.name}%` } });
		}

		const entities = await qb.getResult();
		return entities.map(entity => this.brandOutputMapper.entityToOutput(entity));
	}

	@Query(() => BrandOutput, { nullable: true })
	async brand(@Args('id', { type: () => Int }) id: number): Promise<BrandOutput | null> {
		const entity = await this.brandRepository.findOne(id);
		return entity ? this.brandOutputMapper.entityToOutput(entity) : null;
	}
}
