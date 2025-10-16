import { gql } from 'apollo-angular';

export const GET_CONTACTS = gql`
	query {
		departments {
			id
			address
			email
			map
			linkYaMap
			linkYaNavi
			shortName
			telephone
			title
			warehouseCode
			workTime
		}
	}
`;
