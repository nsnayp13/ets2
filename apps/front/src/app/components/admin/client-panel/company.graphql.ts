import { gql } from 'apollo-angular';

export const GET_COMPANY_BY_ID = gql`
	query GetCompanyById($id: Int!) {
		company(id: $id) {
			id
			name
			active
			code1c
			dateCreate
			hasAccountEnabledAccess
			hasAccountEnabledApi
			clients {
				id
				companyId
				departmentId
				addresses {
					id
				}
			}
		}
	}
`;
