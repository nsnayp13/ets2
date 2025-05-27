import { gql } from 'apollo-angular';

export const GET_USERS = gql`
	query GetUsers {
		users {
			id
			name
			secondName
			lastName
			active
			departmentId
			customerId
			partnerId
			phoneWork
			email
			showInListManager
			showInMonitor
			partner {
				id
			}
		}
	}
`;
