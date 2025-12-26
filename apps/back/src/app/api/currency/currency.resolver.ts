import { Query, Resolver } from '@nestjs/graphql';
import { CurrencyRepository } from '@ets/service';
import { CurrencyOutput } from './model/currency.output';
import { CurrencyOutputMapper } from './mappers/currency-output.mapper';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

/**
 * Currency Resolver - Резолвер для работы с валютами
 *
 * @description GraphQL резолвер для получения списка валют из таблицы prdt._d_currency
 */
@Resolver(() => CurrencyOutput)
@UseGuards(AuthGuard)
export class CurrencyResolver {
	constructor(
		private readonly currencyRepo: CurrencyRepository,
		private readonly currencyOutputMapper: CurrencyOutputMapper,
	) {}

	/**
	 * Получение списка всех валют
	 *
	 * @description Query для получения всех валют, отсортированных по названию
	 *
	 * @returns Promise<CurrencyOutput[]> - Массив Output моделей валют
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   currencies {
	 *     code
	 *     name
	 *     rate
	 *     currencyCode
	 *   }
	 * }
	 * ```
	 */
	@Query(() => [CurrencyOutput])
	async currencies(): Promise<CurrencyOutput[]> {
		const entities = await this.currencyRepo.findAllSorted();
		return entities.map(entity => this.currencyOutputMapper.entityToOutput(entity));
	}
}
