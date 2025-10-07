import { computed, inject } from '@angular/core';
import {
	patchState,
	signalStore,
	withComputed,
	withHooks,
	withMethods,
	withState,
} from '@ngrx/signals';
import { PartnerOutput, UserOutput } from '@common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { ContactsUseCase } from './contacts.use-case';
import { UsersGraphqlService } from '../../../../shared/graphql/users/users.graphql';

interface ContactsState {
	users: UserOutput[];
	partners: PartnerOutput[];
	loading: boolean;
}

export const ContactsStore = signalStore(
	{ providedIn: 'root' },

	withState<ContactsState>({
		users: [],
		partners: [],
		loading: false,
	}),

	withDevtools('ContactsStore'),

	withComputed(({ users, partners }) => ({
		partnersWithUsers: computed(() => {
			const userList = users();
			const partnerList = partners();

			const usersByPartnerId = userList
				.filter(user => !!user.partner?.id)
				.reduce((map, user) => {
					const key = Number(user.partner?.id);

					const existing = map.get(key);
					if (existing) {
						existing.push(user);
					} else {
						map.set(key, [user]);
					}
					return map;
				}, new Map<number, UserOutput[]>());

			// Добавляем к партнёрам список пользователей
			return partnerList.map(partner => ({
				...partner,
				users: usersByPartnerId.get(Number(partner.id)) ?? [],
			}));
		}),
	})),

	withMethods(store => {
		const usersGraphqlService = inject(UsersGraphqlService);
		const contactsUseCase = inject(ContactsUseCase);

		return {
			loadUsers() {
				patchState(store, { loading: true });

				usersGraphqlService.getUsers().subscribe({
					next: result => {
						updateState(store, '[Users] Пользователи', {
							users: result.data?.users ?? [],
							loading: false,
						});
					},
					error: () => {
						updateState(store, '[Users] Пользователи Ошибка', {
							users: [],
							loading: false,
						});
					},
				});
			},

			loadPartners() {
				patchState(store, { loading: true });

				contactsUseCase.execute().subscribe({
					next: (partners: PartnerOutput[]) => {
						updateState(store, '[Contacts] Партнеры', { partners, loading: false });
					},
					error: () => {
						updateState(store, '[Contacts] Партнеры Ошибка', {
							partners: [],
							loading: false,
						});
					},
				});
			},

			loadAll() {
				this.loadUsers();
				this.loadPartners();
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
