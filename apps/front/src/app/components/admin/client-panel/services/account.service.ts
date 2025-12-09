import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
import { AccountStore } from './account.signal-store';
import { AccountOutput } from '@common/back-gql/graphql';
import { GET_ACCOUNT } from '../graphql/account.graphql';

@Injectable({ providedIn: 'root' })
export class AccountService {
	private apollo = inject(Apollo);
	private store = inject(AccountStore);
	private queryRef: QueryRef<{ account: AccountOutput[] }, { id: number }> | undefined;

	initQuery(companyId: number) {
		// if (this.queryRef) return;

		this.store.setLoading(true);
		this.queryRef = this.apollo.watchQuery<{ account: AccountOutput[] }, { id: number }>({
			query: GET_ACCOUNT,
			variables: { id: companyId },
			fetchPolicy: 'cache-and-network',
			errorPolicy: 'all',
		});

		this.queryRef.valueChanges.subscribe(result => {
			this.store.setData(result.data?.account ?? []);
		});
	}

	refetch() {
		void this.queryRef?.refetch();
	}
}
