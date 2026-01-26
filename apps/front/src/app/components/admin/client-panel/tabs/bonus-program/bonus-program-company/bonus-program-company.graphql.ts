import { gql } from 'apollo-angular';
import {
	LoyaltyOutput,
	LoyaltyFilterInput,
	LoyaltyCreateInput,
	LoyaltyUpdateInput,
} from '@common/back-gql/graphql';

export const GET_LOYALTIES = gql`
	query GetLoyalties($filter: LoyaltyFilterInput) {
		loyalties(filter: $filter) {
			id
			companyId
			enabled
			brandRates {
				id
				brandId
				loyaltyId
				rate
			}
		}
	}
`;

export interface GetLoyaltiesResponse {
	loyalties: LoyaltyOutput[];
}

export interface GetLoyaltiesVariables {
	filter?: LoyaltyFilterInput;
}

export const GET_LOYALTY = gql`
	query GetLoyalty($id: Int!) {
		loyalty(id: $id) {
			id
			companyId
			enabled
			brandRates {
				id
				brandId
				loyaltyId
				rate
			}
		}
	}
`;

export interface GetLoyaltyResponse {
	loyalty: LoyaltyOutput | null;
}

export interface GetLoyaltyVariables {
	id: number;
}

export const CREATE_LOYALTY = gql`
	mutation CreateLoyalty($input: LoyaltyCreateInput!) {
		createLoyalty(input: $input) {
			id
			companyId
			enabled
			brandRates {
				id
				brandId
				loyaltyId
				rate
			}
		}
	}
`;

export interface CreateLoyaltyResponse {
	createLoyalty: LoyaltyOutput;
}

export interface CreateLoyaltyVariables {
	input: LoyaltyCreateInput;
}

export const UPDATE_LOYALTY = gql`
	mutation UpdateLoyalty($input: LoyaltyUpdateInput!) {
		updateLoyalty(input: $input) {
			id
			companyId
			enabled
			brandRates {
				id
				brandId
				loyaltyId
				rate
			}
		}
	}
`;

export interface UpdateLoyaltyResponse {
	updateLoyalty: LoyaltyOutput;
}

export interface UpdateLoyaltyVariables {
	input: LoyaltyUpdateInput;
}

export const DELETE_LOYALTY = gql`
	mutation DeleteLoyalty($id: Int!) {
		deleteLoyalty(id: $id)
	}
`;

export interface DeleteLoyaltyResponse {
	deleteLoyalty: boolean;
}

export interface DeleteLoyaltyVariables {
	id: number;
}
