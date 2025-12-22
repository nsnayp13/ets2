import { gql } from '@apollo/client';
import type { AddressOutput } from '@common/back-gql/graphql';

export const GET_ADDRESS = gql`
	query GetAddress($ids: [String!]!) {
		addresses(ids: $ids) {
			id
			addressString
			addressCustom
			city
			region
			country
			street
			cityArea
			settlement
			house
			flat
			postalCode
			geoLat
			geoLon
		}
	}
`;

export interface GetAddressResponse {
	addresses: AddressOutput[];
}

export const CREATE_ADDRESS = gql`
	mutation CreateAddress($input: AddressCreateInput!) {
		createAddress(input: $input) {
			id
			addressString
			addressCustom
			city
			region
			country
			street
			cityArea
			settlement
			house
			flat
			postalCode
			geoLat
			geoLon
		}
	}
`;

export interface CreateAddressResponse {
	createAddress: AddressOutput;
}

export const UPDATE_ADDRESS = gql`
	mutation UpdateAddress($input: AddressUpdateInput!) {
		updateAddress(input: $input) {
			id
			addressString
			addressCustom
			city
			region
			country
			street
			cityArea
			settlement
			house
			flat
			postalCode
			geoLat
			geoLon
		}
	}
`;

export interface UpdateAddressResponse {
	updateAddress: AddressOutput;
}
