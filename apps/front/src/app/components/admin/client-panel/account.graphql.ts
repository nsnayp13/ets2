import { gql } from 'apollo-angular';

export const GET_ACCOUNT = gql`
	query GetAccount($id: Int!) {
		account(id: $id) {
			active
			apiEnabled
			branchId
			complexEnabled
			contractorDefaultId
			dateCreate
			email
			hideCheap
			hideCheapValue
			id
			maxHitCount
			minOrderSum
			phone
		}
	}
`;
