import { gql } from 'apollo-angular';
import {
	BrandOutput,
	BrandFilterInput,
	DiscountBrandOutput,
	DiscountOutput,
	AccountOutput,
} from '@common/back-gql/graphql';

export const GET_BRAND = gql`
	query GetBrand($id: Int!) {
		brand(id: $id) {
			id
			name
			code
		}
	}
`;

export const GET_BRANDS = gql`
	query GetBrands($filter: BrandFilterInput) {
		brands(filter: $filter) {
			id
			name
			code
			dateCreate
			mainBrandId
			markDeletion
			treated
		}
	}
`;

export const GET_DISCOUNT_BRANDS = gql`
	query GetDiscountBrands($accountId: Int!) {
		discountBrands(accountId: $accountId) {
			id
			accountId
			brandId
			discountId
			active
			discountNewId
		}
	}
`;

export const GET_ACCOUNT = gql`
	query GetAccount($id: Int!) {
		account(id: $id) {
			id
			discountId
		}
	}
`;

export const GET_DISCOUNTS = gql`
	query GetDiscounts {
		discounts {
			id
			name
			coef
			s
		}
	}
`;

export interface GetBrandResponse {
	brand: BrandOutput | null;
}

export interface GetBrandVariables {
	id: number;
}

export interface GetBrandsResponse {
	brands: BrandOutput[];
}

export interface GetBrandsVariables {
	filter?: BrandFilterInput;
}

export interface GetDiscountBrandsResponse {
	discountBrands: DiscountBrandOutput[];
}

export interface GetDiscountBrandsVariables {
	accountId: number;
}

export interface GetAccountResponse {
	account: AccountOutput | null;
}

export interface GetAccountVariables {
	id: number;
}

export interface GetDiscountsResponse {
	discounts: DiscountOutput[];
}

export const UPDATE_DISCOUNT_BRANDS = gql`
	mutation UpdateDiscountBrands($input: DiscountBrandUpdateInput!) {
		updateDiscountBrands(input: $input) {
			id
			accountId
			brandId
			discountId
			active
			discountNewId
		}
	}
`;

export const CREATE_DISCOUNT_BRAND = gql`
	mutation CreateDiscountBrand($input: DiscountBrandCreateInput!) {
		createDiscountBrand(input: $input) {
			id
			accountId
			brandId
			discountId
			active
			discountNewId
		}
	}
`;

export interface UpdateDiscountBrandsResponse {
	updateDiscountBrands: DiscountBrandOutput[];
}

export interface CreateDiscountBrandResponse {
	createDiscountBrand: DiscountBrandOutput;
}

export interface UpdateDiscountBrandsVariables {
	input: {
		accountId: number;
		items: Array<{
			id?: number;
			brandId: number;
			discountId: number;
			active: boolean;
			discountNewId?: number | null;
		}>;
	};
}

export const PATCH_ACCOUNT = gql`
	mutation PatchAccount($input: AccountPatchInput!) {
		patchAccount(input: $input) {
			id
			discountId
		}
	}
`;

export interface PatchAccountResponse {
	patchAccount: {
		id: number;
		discountId: number | null;
	};
}

export interface PatchAccountVariables {
	input: {
		id: number;
		discountId?: number | null;
	};
}
