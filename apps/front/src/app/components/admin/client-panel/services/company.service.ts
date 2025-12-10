import { inject, Injectable } from '@angular/core';
import { Apollo, QueryRef } from 'apollo-angular';
import { CompanyStore } from './company.signal-store';
import { CompanyOutput } from '@common/back-gql/graphql';
import { GET_COMPANY_BY_ID } from '../graphql/company.graphql';

@Injectable({ providedIn: 'root' })
export class CompanyService {
	private apollo = inject(Apollo);
	private store = inject(CompanyStore);
	private queryRef: QueryRef<{ company: CompanyOutput[] }, { id: number }> | undefined;

	initQuery(companyId: number) {
		this.store.setLoading(true);
		this.queryRef = this.apollo.watchQuery<{ company: CompanyOutput[] }, { id: number }>({
			query: GET_COMPANY_BY_ID,
			variables: { id: companyId },
			fetchPolicy: 'network-only',
			errorPolicy: 'all',
		});

		this.queryRef.valueChanges.subscribe(result => {
			this.store.setData(result.data?.company ?? []);
		});
	}

	refetch() {
		void this.queryRef?.refetch();
	}
}
