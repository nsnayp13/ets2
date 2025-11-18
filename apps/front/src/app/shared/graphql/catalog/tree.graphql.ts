import { Apollo } from 'apollo-angular';
import { inject, Injectable } from '@angular/core';
import { GET_CATALOG_TREE } from './tree.query';
import { CatalogLevelOutput } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class CatalogTreeGraphqlService {
	private apollo = inject(Apollo);

	getCatalogTree(variables?: { limit?: number; productId?: string; hitId?: number }) {
		return this.apollo.watchQuery<{ catalogLevels: CatalogLevelOutput[] }>({
			query: GET_CATALOG_TREE,
			variables,
			fetchPolicy: 'network-only',
		}).valueChanges;
	}
}
