import { effect, inject, Injectable, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_BASKETS } from '../../components/cart/baskets.query';
import { BasketModel } from '@common/back-gql/graphql';
import { SessionService } from '../../core/services/session.service';
import { LocalStorageSyncService } from '../../core/services/local-storage-sync.service';
import { LocalStorageService } from '../../core/services/local-storage.service';

@Injectable({ providedIn: 'root' })
export class BasketStore {
	readonly localStorageSyncService = inject(LocalStorageSyncService);
	sessionService = inject(SessionService);
	private localStorage = inject(LocalStorageService);

	readonly baskets = signal<BasketModel[]>([]);

	constructor(private apollo: Apollo) {
		effect(() => {
			this.sessionService.getSession();
			this.loadBaskets();
		});
	}

	loadBaskets() {
		this.apollo
			.watchQuery<{ baskets: BasketModel[] }>({
				query: GET_BASKETS,
				fetchPolicy: 'network-only',
			})
			.valueChanges.subscribe(({ data }) => {
				const baskets = data?.baskets || [];
				this.baskets.set(baskets);

				if (baskets.length > 0) {
					this.localStorage.setItem('basketActiveId', baskets[0].id);
				}
			});
	}
}
