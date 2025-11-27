import { Query, Resolver, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { ContractorService } from '@ets/service';
import { ContractorOutput } from './model/contractor.output';
import { ContractorSearchFilterInput } from './model/contractor-search-filter.input';
import { ContractorOutputMapper } from './mappers/contractor-output.mapper';

/**
 * Contractor Resolver - Резолвер для работы с контрагентами
 *
 * @description GraphQL резолвер для управления контрагентами.
 * Поддерживает поиск контрагентов в БД и через dadata API.
 */
@Resolver(() => ContractorOutput)
@UseGuards(AuthGuard)
export class ContractorResolver {
	constructor(
		private readonly contractorService: ContractorService,
		private readonly contractorOutputMapper: ContractorOutputMapper,
	) {}

	/**
	 * Поиск контрагентов
	 *
	 * @description Ищет контрагентов сначала в БД по ИНН и названию.
	 * Если ничего не найдено и включен флаг dadata, делает запрос в dadata API.
	 *
	 * @param filter - Фильтр поиска (searchQuery, dadata)
	 * @returns Массив контрагентов из БД и/или dadata
	 */
	@Query(() => [ContractorOutput], {
		name: 'searchContractors',
		description: 'Поиск контрагентов в БД и/или через dadata API',
	})
	async searchContractors(
		@Args('filter', { type: () => ContractorSearchFilterInput })
		filter: ContractorSearchFilterInput,
	): Promise<ContractorOutput[]> {
		const searchResult = await this.contractorService.search({
			searchQuery: filter.searchQuery,
			dadata: filter.dadata,
		});

		const dbResults = searchResult.dbContractors.map(contractor =>
			this.contractorOutputMapper.entityToOutput(contractor),
		);

		const dadataResults = searchResult.dadataContractors.map(dadataData =>
			this.contractorOutputMapper.dadataToOutput(dadataData),
		);

		return [...dbResults, ...dadataResults];
	}
}
