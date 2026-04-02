import { gql } from 'apollo-angular';
import { CompanyOutput, ClientOutput } from '@common/back-gql/graphql';

// Запрос для получения клиента с компанией и подразделением
export const GET_CLIENT_WITH_COMPANY = gql`
	query GetClientWithCompany($id: Int!) {
		client(id: $id) {
			id
			companyId
			departmentId
			company {
				id
				name
			}
			department {
				id
				title
			}
		}
	}
`;

// Запрос для получения компании с подразделениями
export const GET_COMPANY_WITH_DEPARTMENTS = gql`
	query GetCompanyWithDepartments($id: Int!) {
		company(id: $id) {
			id
			name
			clients {
				id
				departmentId
				department {
					id
					title
				}
			}
		}
	}
`;

// Мутация для переноса контрагента к клиенту
export const MOVE_CONTRACTOR_TO_CLIENT = gql`
	mutation MoveContractorToClient($contractorId: Int!, $clientId: Int!) {
		moveContractorToClient(contractorId: $contractorId, clientId: $clientId) {
			id
			contractorId
			clientId
		}
	}
`;

export const MOVE_ACCOUNT_TO_CLIENT = gql`
	mutation MoveAccountToClient($accountId: Int!, $clientId: Int!) {
		moveAccountToClient(accountId: $accountId, clientId: $clientId) {
			id
			accountId
			clientId
		}
	}
`;

export const MOVE_ADDRESS_TO_CLIENT = gql`
	mutation MoveAddressToClient($addressId: Int!, $clientId: Int!) {
		moveAddressToClient(addressId: $addressId, clientId: $clientId) {
			id
			addressId
			clientId
		}
	}
`;

export const MOVE_CONTACT_TO_CLIENT = gql`
	mutation MoveContactToClient($contactId: Int!, $clientId: Int!) {
		moveContactToClient(contactId: $contactId, clientId: $clientId) {
			id
			contactId
			clientId
		}
	}
`;

export interface GetClientWithCompanyResponse {
	client: ClientOutput | null;
}

export interface GetCompanyWithDepartmentsResponse {
	company: CompanyOutput | null;
}

export interface MoveContractorToClientResponse {
	moveContractorToClient: {
		id: number;
		contractorId: number;
		clientId: number;
	};
}

export interface MoveContractorToClientVariables {
	contractorId: number;
	clientId: number;
}

export interface MoveAccountToClientResponse {
	moveAccountToClient: {
		id: number;
		accountId: number;
		clientId: number;
	};
}

export interface MoveAccountToClientVariables {
	accountId: number;
	clientId: number;
}

export interface MoveAddressToClientResponse {
	moveAddressToClient: {
		id: number;
		addressId: number;
		clientId: number;
	};
}

export interface MoveAddressToClientVariables {
	addressId: number;
	clientId: number;
}

export interface MoveContactToClientResponse {
	moveContactToClient: {
		id: number;
		contactId: number;
		clientId: number;
	};
}

export interface MoveContactToClientVariables {
	contactId: number;
	clientId: number;
}
