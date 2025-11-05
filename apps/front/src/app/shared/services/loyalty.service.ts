import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
import { GET_LOYALTY } from '../graphql/loyalty/loyalty.graphql';
import { LoyaltyStore } from '../signal-store/loyalty.signal-store';
import { LoyaltyProductOutput } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class LoyaltyService {
	private apollo = inject(Apollo);
	private store = inject(LoyaltyStore);
	private queryRef:
		| QueryRef<{ loyaltyProductsAccountCtx: LoyaltyProductOutput[] }, Record<string, never>>
		| undefined;

	initQuery() {
		if (this.queryRef) return;

		this.store.setLoading(true);
		this.queryRef = this.apollo.watchQuery<
			{ loyaltyProductsAccountCtx: LoyaltyProductOutput[] },
			Record<string, never>
		>({
			query: GET_LOYALTY,
			fetchPolicy: 'cache-and-network',
			errorPolicy: 'all',
		});

		this.queryRef.valueChanges.subscribe(result => {
			this.store.setData(result.data?.loyaltyProductsAccountCtx ?? []);
		});
	}

	refetch() {
		void this.queryRef?.refetch();
	}
}
