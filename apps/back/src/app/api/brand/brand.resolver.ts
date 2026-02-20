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

		// Если переданы оба фильтра (обычно они одинаковые для поиска), используем OR логику через raw SQL
		if (filter?.code && filter?.name) {
			const searchText = filter.code; // Используем один текст для поиска
			// Используем raw SQL для OR условий, так как QueryBuilder может не поддерживать $or напрямую
			qb.where('(b.code ILIKE ? OR b.name ILIKE ?)', [`%${searchText}%`, `%${searchText}%`]);
		} else {
			// Если передан только один фильтр, используем его
			if (filter?.code) {
				qb.where({ code: { $like: `%${filter.code}%` } });
			}

			if (filter?.name) {
				qb.where({ name: { $like: `%${filter.name}%` } });
			}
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
