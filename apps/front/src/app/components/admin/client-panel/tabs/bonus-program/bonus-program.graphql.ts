import { gql } from 'apollo-angular';
import {
	OzonOutput,
	OzonFilterInput,
	OzonCreateInput,
	OzonUpdateInput,
	DepartmentOutput,
} from '../../../../../../../../common/back-gql/graphql';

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
			brandRates {
				id
				brandId
				rate
				bonusPersonId
			}
			departments {
				id
				departmentId
				bonusPersonId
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
			brandRates {
				id
				brandId
				rate
				bonusPersonId
			}
			departments {
				id
				departmentId
				bonusPersonId
			}
		}
	}
`;

export interface CreateOzonResponse {
	createOzon: OzonOutput;
}

export interface CreateOzonVariables {
	input: OzonCreateInput;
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
			brandRates {
				id
				brandId
				rate
				bonusPersonId
			}
			departments {
				id
				departmentId
				bonusPersonId
			}
		}
	}
`;

export interface UpdateOzonResponse {
	updateOzon: OzonOutput;
}

export interface UpdateOzonVariables {
	input: OzonUpdateInput;
}

export const DELETE_OZON = gql`
	mutation DeleteOzon($id: Int!) {
		deleteOzon(id: $id)
	}
`;

export interface DeleteOzonResponse {
	deleteOzon: boolean;
}

export interface DeleteOzonVariables {
	id: number;
}

export const GET_CLIENT_CONTACTS = gql`
	query GetClientContacts($id: Int!) {
		client(id: $id) {
			id
			contacts {
				id
				name
				secondName
				lastName
				enabled
				phones {
					id
					phoneNumber
					ext
				}
			}
		}
	}
`;

export interface GetClientContactsResponse {
	client: {
		id: number;
		contacts: Array<{
			id: number;
			name: string | null;
			secondName: string | null;
			lastName: string | null;
			enabled: boolean;
			phones: Array<{
				id: number;
				phoneNumber: string;
				ext: string | null;
			}>;
		}> | null;
	} | null;
}

export interface GetClientContactsVariables {
	id: number;
}

export const GET_COMPANY_CONTACTS = gql`
	query GetCompanyContacts($id: Int!) {
		company(id: $id) {
			id
			clients {
				id
				contacts {
					id
					name
					secondName
					lastName
					enabled
					phones {
						id
						phoneNumber
						ext
					}
				}
			}
		}
	}
`;

export interface GetCompanyContactsResponse {
	company: {
		id: number;
		clients: Array<{
			id: number;
			contacts: Array<{
				id: number;
				name: string | null;
				secondName: string | null;
				lastName: string | null;
				enabled: boolean;
				phones: Array<{
					id: number;
					phoneNumber: string;
					ext: string | null;
				}>;
			}> | null;
		}> | null;
	} | null;
}

export interface GetCompanyContactsVariables {
	id: number;
}

export const GET_DEPARTMENTS = gql`
	query GetDepartments {
		departments {
			id
			title
		}
	}
`;

export interface GetDepartmentsResponse {
	departments: DepartmentOutput[];
}
