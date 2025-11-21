import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import {
	GET_ACCOUNT_SEARCH,
	GET_HISTORY_PRODUCT_SEARCH,
	GET_PRODUCT_SEARCH,
	GET_PRODUCTS_SEARCH,
	GET_PROFILE,
} from '../search-header.graphql';
import {
	AccountSearch,
	ProductHitHistory,
	ProductOutput,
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

	/**
	 * Поиск товаров для неавторизованных пользователей
	 * Использует запрос products с фильтром по oem (article)
	 */
	getProductsSearch(article: string) {
		return this.apollo
			.watchQuery<{ products: ProductOutput[] }>({
				query: GET_PRODUCTS_SEARCH,
				variables: {
					filter: {
						oem: article,
					},
				},
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(
				map(result => {
					// Адаптируем ProductOutput[] к формату ProductSearch[]
					// Без hitId и stockType, как указано в требованиях
					return result.data.products.map(
						product =>
							({
								id: product.id,
								brand: product.brand?.code || '',
								oem: product.oem || '',
								name: product.name || '',
								groupId: product.groupId,
								// Поля, которых нет в ProductOutput для неавторизованных:
								hitId: 0, // Заглушка, но не используется
								hitKey: undefined,
								total: undefined,
								stockType: undefined,
								department: undefined,
							}) as ProductSearch,
					);
				}),
			);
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
