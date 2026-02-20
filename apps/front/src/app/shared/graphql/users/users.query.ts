import { gql } from 'apollo-angular';

export const GET_USERS = gql`
	query GetUsers($filter: UserFilterInput) {
		users(filter: $filter) {
			id
			name
			name1c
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
			photoFile {
				filepath
			}
			department {
				id
			}
			section {
				id
				title
			}
		}
	}
`;
