import { gql } from 'apollo-angular';

export const GET_PROFILE = gql`
	query profile {
		profile {
			accountId
			userId
			email
			role
			componentRights {
				id
				name
			}
		}
	}
`;

export const ACCOUNT_DETAIL = gql`
	query AccountDetail($id: Float!) {
		accountDetail(id: $id) {
			active
			apiEnabled
			clientName
			complexEnabled
			email
			id
			minOrderSum
		}
	}
`;
