import { gql } from 'apollo-angular';

export const GET_CLIENTS = gql`
	query GetClients($filter: ClientFilterInput, $statPeriod: [String!]!) {
		clients(filter: $filter) {
			id
			potential
			pontentialLabel
			companyId
			departmentId
			responsibleId
			accountFirstDateCreate
			firstAccountSourceId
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
			clientStatDay(filter: { period: $statPeriod }) {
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

export const GET_HITS = gql`
	query GetHits($filter: HitFilterInput!) {
		hits(filter: $filter) {
			id
			text
			dateCreate
			type
			inStock
			qtyBestOffer
			priceBestOffer
			productId
			accountId
			userId
			catalogLevelId
			product {
				id
				name
				oem
				brand {
					id
					name
				}
			}
			account {
				id
				email
			}
			user {
				id
				shortName
			}
			catalogLevel {
				id
				name
			}
			isInBasket
			isInOrder
		}
	}
`;

export const GET_HIT_OFFERS = gql`
	query GetHitOffers($filter: HitOfferFilterInput!) {
		hitOffers(filter: $filter) {
			id
			price
			srok
			rest
			hitId
			offerId
			offer {
				id
				price
				rest
				productId
				priceListId
				product {
					id
					name
					oem
					brand {
						id
						name
					}
				}
				priceList {
					id
					name
				}
			}
		}
	}
`;

export const GET_ITEMS = gql`
	query GetItems($filter: ItemFilterInput!) {
		items(filter: $filter) {
			id
			statusId
			dateCreate
			offerId
			accountId
			qty
			orderId
			price
			basketId
			hitId
			avia
			account {
				id
				email
			}
			hit {
				id
				text
				dateCreate
			}
			offer {
				id
				price
				rest
				productId
				priceListId
				product {
					id
					name
					oem
					brand {
						id
						name
					}
				}
				priceList {
					id
					name
				}
			}
		}
	}
`;
