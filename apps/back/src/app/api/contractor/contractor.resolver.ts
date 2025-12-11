import { Query, Resolver, Args, Mutation } from '@nestjs/graphql';
import { Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { ContractorService } from '@ets/service';
import { ContractorOutput } from './model/contractor.output';
import { ContractorSearchFilterInput } from './model/contractor-search-filter.input';
import { ContractorOutputMapper } from './mappers/contractor-output.mapper';
import { ContractorCreateInput } from './model/contractor-create.input';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

/**
 * Contractor Resolver - Резолвер для работы с контрагентами
 *
 * @description GraphQL резолвер для управления контрагентами.
 * Поддерживает поиск контрагентов в БД и через dadata API.
 */
@Resolver(() => ContractorOutput)
@UseGuards(AuthGuard)
export class ContractorResolver {
	private readonly logger = new Logger(ContractorResolver.name);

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

	/**
	 * Создание нового контрагента
	 *
	 * @description Mutation для создания контрагента. После создания контрагента
	 * создает партнера и контрагента в 1С через КА perehod и сохраняет refKey в поле uid1c.
	 *
	 * @param input - Input модель ContractorCreateInput с валидаторами
	 * @returns Promise<ContractorOutput> - Output модель созданного контрагента
	 *
	 * @example
	 * ```graphql
	 * mutation {
	 *   createContractor(input: {
	 *     title: "ООО Рога и Копыта"
	 *     typeId: 1
	 *     inn: "1234567890"
	 *     kpp: "123456789"
	 *   }) {
	 *     id
	 *     title
	 *     uid1c
	 *   }
	 * }
	 * ```
	 */
	@Mutation(() => ContractorOutput)
	async createContractor(@Args('input') input: ContractorCreateInput): Promise<ContractorOutput> {
		try {
			const entity = await this.contractorService.createWith1c(input);
			return this.contractorOutputMapper.entityToOutput(entity);
		} catch (error) {
			// Ошибки уже обработаны на уровнях Service и 1C Service с указанием этапа
			// Пробрасываем как есть для сохранения контекста ошибки
			if (error instanceof BadRequestException || error instanceof NotFoundException) {
				// Ошибки валидации и бизнес-логики пробрасываем как есть
				this.logger.warn(`Ошибка при создании контрагента: ${error.message}`);
				throw error;
			}
			// Неожиданные ошибки логируем детально и оборачиваем
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.logger.error('Неожиданная ошибка при создании контрагента:', error);
			throw new BadRequestException(`Ошибка при создании контрагента: ${errorMessage}`);
		}
	}
}
