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
				department {
					title
				}
				responsible {
					shortName
				}
				id
				companyId
				departmentId
				hitManagerPercent
				addresses {
					id
					city
				}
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
				accounts {
					id
					email
				}
				contractors {
					id
					title
					inn
				}
			}
		}
	}
`;
