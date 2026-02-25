import { Injectable, signal, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_USERS_LOOKUP } from '@app/shared/components/uni-select-lookup/users-select-lookup.graphql';
import { GetUsersLookupResponse } from '@app/shared/components/uni-select-lookup/users-select-lookup.graphql';
import { map, catchError, of } from 'rxjs';

/** Стор списка пользователей для lookup в админке (таблицы, селекты). */
@Injectable({ providedIn: 'root' })
export class AdminUserStore {
	private apollo = inject(Apollo);

	readonly users = signal<{ id: number; fullName: string }[]>([]);
	readonly loading = signal(false);
	readonly error = signal<unknown>(null);

	load(): void {
		if (this.users().length > 0) return;
		this.loading.set(true);
		this.error.set(null);
		this.apollo
			.query<GetUsersLookupResponse>({ query: GET_USERS_LOOKUP })
			.pipe(
				map(res => (res.data?.users ?? []).map(u => ({ id: u.id, fullName: (u.fullName ?? [u.name, u.lastName].filter(Boolean).join(' ')) || String(u.id) }))),
				catchError(err => {
					this.error.set(err);
					return of([]);
				}),
			)
			.subscribe(list => {
				this.users.set(list);
				this.loading.set(false);
			});
	}
}
