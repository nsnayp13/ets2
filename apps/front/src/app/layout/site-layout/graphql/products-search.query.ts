import { gql } from 'apollo-angular';

/**
 * Поиск товаров без авторизации (products query).
 * Используется в Header для неавторизованных пользователей.
 * Поддерживает oemSearch (по артикулу) и nameSearch (по названию).
 */
export const GET_PRODUCTS_SEARCH = gql`
	query ProductsSearch($filter: ProductFilterInput) {
		products(filter: $filter) {
			id
			oem
			name
			brand {
				id
				code
				name
			}
			images {
				id
				path
				productId
			}
		}
	}
`;
