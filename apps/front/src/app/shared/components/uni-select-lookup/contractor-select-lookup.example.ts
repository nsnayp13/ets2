import { ContractorOutput } from '@common/back-gql/graphql';
import { LookupConfig, GetItemQuery, GetItemsQuery } from './uni-select-lookup.types';
import { GET_CONTRACTOR_LOOKUP, GET_CONTRACTORS_LOOKUP } from './contractors-select-lookup.graphql';

function getContractorLabel(c: ContractorOutput): string {
	const parts: string[] = [];
	if (c.title) parts.push(c.title);
	else if (c.fullName) parts.push(c.fullName);
	if (c.inn) parts.push(`ИНН: ${c.inn}`);
	if (c.kpp) parts.push(`КПП: ${c.kpp}`);
	return parts.length > 0 ? parts.join(', ') : `ID: ${c.id ?? '?'}`;
}

/**
 * Фабрика для создания конфигурации lookup контрагентов
 */
export function createContractorLookupConfig(
	options?: Partial<LookupConfig<ContractorOutput>>,
): LookupConfig<ContractorOutput> {
	return {
		minSearchLength: 2,
		debounceTime: 300,
		placeholder: 'Выберите контрагента',
		filterPlaceholder: 'Введите минимум 2 символа для поиска по наименованию или ИНН...',
		labelFn: getContractorLabel,
		idFn: (c: ContractorOutput) => c.id ?? 0,
		createFilterFromSearch: (searchText: string) => ({
			searchQuery: searchText,
			dadata: false,
		}),
		...options,
	};
}

/**
 * Запрос одного контрагента
 */
export function createGetContractorQuery(): GetItemQuery<ContractorOutput> {
	return {
		query: GET_CONTRACTOR_LOOKUP,
		variables: { id: 0 },
	};
}

/**
 * Запрос списка контрагентов
 */
export function createGetContractorsQuery(): GetItemsQuery<
	ContractorOutput,
	{ searchQuery: string; dadata?: boolean }
> {
	return {
		query: GET_CONTRACTORS_LOOKUP,
		variables: { filter: { searchQuery: '', dadata: false } },
	};
}
