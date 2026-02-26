import { gql } from 'apollo-angular';
import type { ProductFilterInput, ProductOutput } from '@common/back-gql/graphql';

export type { ProductOutput };

/**
 * Тип фильтра для product-lookup.
 * Расширяет ProductFilterInput полями oemSearch/nameSearch, которые присутствуют
 * в схеме (back.gql), но ещё не попали в сгенерированный graphql.ts.
 */
export type ProductLookupFilter = ProductFilterInput & {
	oemSearch?: string | null;
	nameSearch?: string | null;
};

export interface ProductsLookupResponse {
	products: Pick<ProductOutput, 'id' | 'oem' | 'name'>[];
}

export interface ProductsLookupVariables {
	filter: ProductLookupFilter;
}

export const PRODUCT_LOOKUP_QUERY = gql`
	query ProductLookupSearch($filter: ProductFilterInput) {
		products(filter: $filter) {
			id
			oem
			name
		}
	}
`;
