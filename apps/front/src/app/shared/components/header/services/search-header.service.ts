import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import {
	GET_ACCOUNT_SEARCH,
	GET_HISTORY_PRODUCT_SEARCH,
	GET_PRODUCT_SEARCH,
	GET_PROFILE,
} from '../search-header.graphql';
import {
	AccountSearch,
	ProductHitHistory,
	ProductSearch,
	ProfileModel,
} from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class SearchHeaderService {
	private apollo = inject(Apollo);

	getProductSearch(query?: string, type = 0) {
		return this.apollo
			.watchQuery<{ productSearch: ProductSearch[] }>({
				query: GET_PRODUCT_SEARCH,
				variables: {
					query: query,
					type,
				},
				fetchPolicy: 'network-only',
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

	getAccountSearch(query: string) {
		return this.apollo
			.watchQuery<{ accountSearch: AccountSearch[] }>({
				query: GET_ACCOUNT_SEARCH,
				variables: {
					query: query,
				},
			})
			.valueChanges.pipe(map(result => result.data.accountSearch));
	}

	/**
	 * Получает профиль пользователя
	 */
	getProfile() {
		return this.apollo
			.watchQuery<{ profile: ProfileModel }>({
				query: GET_PROFILE,
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data.profile));
	}
}
