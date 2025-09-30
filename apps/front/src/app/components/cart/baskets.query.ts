import { gql } from 'apollo-angular';

export const GET_BASKETS = gql`
	query GetBaskets {
		baskets {
			id
			title
			sum
		}
	}
`;
