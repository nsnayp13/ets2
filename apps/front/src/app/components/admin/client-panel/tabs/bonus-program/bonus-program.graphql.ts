import { gql } from 'apollo-angular';
import { OzonOutput, OzonFilterInput } from '@common/back-gql/graphql';

export const GET_OZONS = gql`
	query GetOzons($filter: OzonFilterInput) {
		ozons(filter: $filter) {
			id
			approved
			contactPersonId
			phoneId
			contactPerson {
				id
				name
				secondName
				lastName
			}
			phone {
				id
				phoneNumber
				ext
			}
		}
	}
`;

export interface GetOzonsResponse {
	ozons: OzonOutput[];
}

export interface GetOzonsVariables {
	filter?: OzonFilterInput;
}

export const CREATE_OZON = gql`
	mutation CreateOzon($input: OzonCreateInput!) {
		createOzon(input: $input) {
			id
			approved
			contactPersonId
			phoneId
			contactPerson {
				id
				name
				secondName
				lastName
			}
			phone {
				id
				phoneNumber
				ext
			}
		}
	}
`;

export interface CreateOzonResponse {
	createOzon: OzonOutput;
}

export interface CreateOzonVariables {
	input: {
		approved?: boolean;
		contactPersonId: number;
		phoneId: number;
	};
}

export const UPDATE_OZON = gql`
	mutation UpdateOzon($input: OzonUpdateInput!) {
		updateOzon(input: $input) {
			id
			approved
			contactPersonId
			phoneId
			contactPerson {
				id
				name
				secondName
				lastName
			}
			phone {
				id
				phoneNumber
				ext
			}
		}
	}
`;

export interface UpdateOzonResponse {
	updateOzon: OzonOutput;
}

export interface UpdateOzonVariables {
	input: {
		id: string;
		approved?: boolean;
		contactPersonId?: number;
		phoneId?: number;
	};
}
