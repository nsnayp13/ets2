import { gql } from 'apollo-angular';

export const GET_USERS = gql`
	query GetUsers {
		users {
			id
			name
			secondName
			last_name
			active
			department_id
			customer_id
			partner_id
		}
	}
`;
