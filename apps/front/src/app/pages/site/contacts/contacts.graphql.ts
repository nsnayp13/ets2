import { gql } from 'apollo-angular';

export const GET_CONTACTS = gql`
	query {
		partners {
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
