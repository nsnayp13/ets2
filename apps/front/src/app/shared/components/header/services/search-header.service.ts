import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { GET_PRODUCT_SEARCH } from '../search-header.graphql';
import { ProductSearch } from '../../../../../../../common/back-gql/graphql';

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
					query: query, // <-- обязательно передаем!
				},
			})
			.valueChanges.pipe(map(result => result.data.productSearch));
	}
}
