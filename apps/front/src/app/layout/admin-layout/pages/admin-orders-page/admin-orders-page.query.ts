import { gql } from 'apollo-angular';

/** Границы календарного дня в локальной TZ браузера (ISO для GraphQL DateTime). */
export function getLocalCalendarDayBoundsIso(): { startIso: string; endIso: string } {
	const now = new Date();
	const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
	const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
	return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export const ADMIN_ORDERS_LIST = gql`
	query AdminOrdersList($filter: OrderFilterInput) {
		orders(filter: $filter) {
			id
			uuid
			dateCreate
			sum
			itemsCount
			clientCompanyName
			clientResponsible {
				id
				fullName
				lastName
				name
				secondName
			}
		}
	}
`;

export const ADMIN_ORDER_DETAIL = gql`
	query AdminOrderDetail($id: Int!) {
		order(id: $id) {
			id
			uuid
			dateCreate
			comment
			sum
			accountId
			clientCompanyName
			account {
				id
				email
			}
			clientResponsible {
				id
				fullName
				lastName
				name
				secondName
			}
			items {
				id
				qty
				price
				offerId
				hitId
				offer {
					id
					name
					priceList {
						id
						name
						deliveryDays
						updateDays
					}
					product {
						id
						oem
						name
						brand {
							code
						}
					}
				}
			}
		}
	}
`;

export const ADMIN_PRODUCT_OFFER_FOR_ORDER = gql`
	query AdminProductOfferForOrder($productId: Float!, $hitId: Int) {
		productOffer(productId: $productId, hitId: $hitId) {
			product {
				id
				brand
				oem
				name
			}
			offers {
				id
				productId
				name
				brand
				oem
				prices {
					price
					priceOrigin
					specialPrice
				}
				pricelist {
					id
					shortName
					name
				}
			}
		}
	}
`;

export const ADMIN_PRODUCT_SEARCH = gql`
	query AdminProductSearch($query: String!, $brand: String) {
		productSearch(query: $query, brand: $brand) {
			id
			brand
			oem
			name
			hitId
		}
	}
`;

export const ADMIN_ORDER_CREATE_FROM_LINES = gql`
	mutation AdminOrderCreateFromLines($input: AdminOrderCreateFromLinesInput!) {
		adminOrderCreateFromLines(input: $input) {
			id
		}
	}
`;
