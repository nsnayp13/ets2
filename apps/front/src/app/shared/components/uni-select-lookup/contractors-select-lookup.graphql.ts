import { gql } from 'apollo-angular';

/**
 * GraphQL запросы для lookup контрагентов
 */

/** Запрос одного контрагента по ID */
export const GET_CONTRACTOR_LOOKUP = gql`
	query GetContractorLookup($id: Int!) {
		contractor(id: $id) {
			id
			title
			inn
			kpp
			fullName
			address
		}
	}
`;

/** Запрос списка контрагентов с фильтром */
export const GET_CONTRACTORS_LOOKUP = gql`
	query GetContractorsLookup($filter: ContractorSearchFilterInput!) {
		searchContractors(filter: $filter) {
			id
			title
			inn
			kpp
			fullName
			address
		}
	}
`;
