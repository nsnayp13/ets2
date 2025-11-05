import { gql } from 'apollo-angular';

export const GET_LOYALTY = gql`
	query Loyalty {
		loyaltyProductsAccountCtx {
			basketProgram
			basketProgramMinSum
			description
			enabled
			id
			images {
				id
				name
				path
				extension
				blob
			}
			name
			onOrder
			price
			products {
				brand
				description
				id
				images {
					id
					name
					path
					extension
					blob
				}
				max
				name
				oem
				offers {
					id
					price
					qty
					srok
					departmentId
				}
				param
				price
				productId
			}
			selfmade
			typeId
		}
	}
`;
