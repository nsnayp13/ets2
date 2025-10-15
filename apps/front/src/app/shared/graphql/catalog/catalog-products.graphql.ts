import { Apollo } from 'apollo-angular';
import { inject, Injectable } from '@angular/core';
import { CatalogProductOutput } from '@common/back-gql/graphql';
import { GET_CATALOG_PRODUCTS } from './catalog-products.query';

@Injectable({ providedIn: 'root' })
export class CatalogProductsGraphqlService {
	apollo = inject(Apollo);

	public getCatalogProducts(catalogLevelId: number) {
		return this.apollo.watchQuery<{ catalogProducts: CatalogProductOutput[] }>({
			query: GET_CATALOG_PRODUCTS,
			variables: { catalogLevelId },
		});
	}

	public getCatalogProductsLoader(catalogLevelId: number) {
		return this.apollo.watchQuery<{ catalogProducts: CatalogProductOutput[] }>({
			query: GET_CATALOG_PRODUCTS,
			variables: { catalogLevelId },
			fetchPolicy: 'network-only',
		});
	}
}
