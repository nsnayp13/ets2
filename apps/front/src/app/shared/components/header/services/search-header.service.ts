import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { GET_HISTORY_PRODUCT_SEARCH, GET_PRODUCT_SEARCH } from '../search-header.graphql';
import { ProductHitHistory, ProductSearch } from '../../../../../../../common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class SearchHeaderService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_PRODUCT_SEARCH }).valueChanges;
	}

	getProductSearch(query: string) {
		return this.apollo
			.watchQuery<{ productSearch: ProductSearch[] }>({
				query: GET_PRODUCT_SEARCH,
				variables: {
					query: query,
				},
			})
			.valueChanges.pipe(map(result => result.data.productSearch));
	}

	getHistoryProductSearch() {
		return this.apollo
			.watchQuery<{ productHitHistory: ProductHitHistory[] }>({
				query: GET_HISTORY_PRODUCT_SEARCH,
			})
			.valueChanges.pipe(map(result => result.data.productHitHistory));
	}
}
