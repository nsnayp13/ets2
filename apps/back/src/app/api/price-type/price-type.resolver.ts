import { Query, Resolver, Args, Int } from '@nestjs/graphql';
import { PriceTypeRepository } from '@ets/service';
import { PriceTypeOutput } from '../pricelist/model/price-type.output';
import { PriceTypeOutputMapper } from '../pricelist/mappers/price-type-output.mapper';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

/**
 * PriceType Resolver - Резолвер для работы с типами цен
 *
 * @description GraphQL резолвер для получения списка типов цен из таблицы prdt.price_type
 */
@Resolver(() => PriceTypeOutput)
@UseGuards(AuthGuard)
export class PriceTypeResolver {
	constructor(
		private readonly priceTypeRepo: PriceTypeRepository,
		private readonly priceTypeOutputMapper: PriceTypeOutputMapper,
	) {}

	/**
	 * Получение списка всех типов цен
	 *
	 * @description Query для получения всех видимых типов цен, отсортированных по названию
	 *
	 * @returns Promise<PriceTypeOutput[]> - Массив Output моделей типов цен
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   priceTypes {
	 *     id
	 *     name
	 *     visible
	 *   }
	 * }
	 * ```
	 */
	@Query(() => [PriceTypeOutput])
	async priceTypes(): Promise<PriceTypeOutput[]> {
		const entities = await this.priceTypeRepo.findAllSorted();
		return entities.map(entity => this.priceTypeOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение типа цены по ID
	 *
	 * @param id - Идентификатор типа цены
	 * @returns Promise<PriceTypeOutput | null> - Output модель типа цены или null если не найден
	 */
	@Query(() => PriceTypeOutput, { nullable: true })
	async priceType(@Args('id', { type: () => Int }) id: number): Promise<PriceTypeOutput | null> {
		const entity = await this.priceTypeRepo.findById(id);
		if (!entity) {
			return null;
		}
		return this.priceTypeOutputMapper.entityToOutput(entity);
	}
}
