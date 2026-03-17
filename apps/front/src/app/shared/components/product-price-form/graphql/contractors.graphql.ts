import { gql } from 'apollo-angular';

export const SEARCH_CONTRACTORS = gql`
	query SearchContractors($filter: ContractorSearchFilterInput!) {
		searchContractors(filter: $filter) {
			id
			title
			inn
			fullName
			address
		}
	}
`;
