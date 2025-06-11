import { gql } from 'apollo-angular';

export const GET_PROFILE = gql`
	query profile {
		profile {
			accountId
			email
			role
			componentRights {
				id
				name
			}
		}
	}
`;
