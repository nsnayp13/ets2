import { gql } from 'apollo-angular';

export const GET_ORDERS = gql`
	query {
		orders {
			id
			sum
			comment
			items {
				id
			}
		}
	}
`;
