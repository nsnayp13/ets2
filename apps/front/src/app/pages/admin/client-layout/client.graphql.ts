import { gql } from 'apollo-angular';

export const GET_CLIENTS = gql`
	query GetClients($filter: ClientFilterInput) {
		clients(filter: $filter) {
			id
			potential
			pontentialLabel
			companyId
			departmentId
			responsibleId
			accountFirstDateCreate
			meetingLastDateCreate
			isHasAccountEnabled
			company {
				id
				name
				code1c
			}
			department {
				id
				title
			}
			responsible {
				id
				shortName
			}
			clientStatDay(filter: { period: ["2025-03-28", "2025-03-29"] }) {
				hitsUniqNalPrice
				hitsCount
				saleSum
			}
		}
	}
`;

export const UPDATE_CLIENT_POTENTIAL = gql`
	mutation UpdateClientPotential($id: Int!, $potential: Int) {
		updateClient(input: { id: $id, potential: $potential }) {
			id
			potential
		}
	}
`;
