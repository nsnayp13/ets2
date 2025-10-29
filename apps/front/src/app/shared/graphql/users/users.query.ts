import { gql } from 'apollo-angular';

export const GET_USERS = gql`
	query GetUsers($filter: UserFilterInput) {
		users(filter: $filter) {
			id
			name
			secondName
			lastName
			active
			sectionId
			accountId
			departmentId
			phoneWork
			email
			showInListManager
			showInMonitor
			department {
				id
			}
		}
	}
`;
