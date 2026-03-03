import { inject, Injectable } from '@angular/core';
import { Resolve, ActivatedRouteSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Apollo } from 'apollo-angular';
import { GET_PRODUCT } from './product.graphql';
import { ProductOutput } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class ProductPageResolver implements Resolve<ProductOutput | null> {
	private apollo = inject(Apollo);

	resolve(route: ActivatedRouteSnapshot): Observable<ProductOutput | null> {
		const brand = route.params['brand'] || route.parent?.params['brand'];
		const article = route.params['article'] || route.parent?.params['article'];

		if (!brand || !article) {
			return of(null);
		}

		return this.apollo
			.query<{ products: ProductOutput[] }>({
				query: GET_PRODUCT,
				variables: {
					filter: {
						brand,
						oem: article,
					},
				},
				errorPolicy: 'all',
				fetchPolicy: 'cache-first',
			})
			.pipe(
				map(result => result.data?.products?.[0] || null),
				catchError(() => of(null)),
			);
	}
}
