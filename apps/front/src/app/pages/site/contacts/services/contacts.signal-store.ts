import { computed, inject } from '@angular/core';
import {
	patchState,
	signalStore,
	withComputed,
	withHooks,
	withMethods,
	withState,
} from '@ngrx/signals';
import { Partner, User } from '../../../../../../../common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { ContactsUseCase } from './contacts.use-case';
import { UsersGraphqlService } from '../../../../shared/graphql/users/users.graphql';

interface ContactsState {
	users: User[];
	partners: Partner[];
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

					if (!map.has(key)) {
						map.set(key, []);
					}

					map.get(key)!.push(user);
					return map;
				}, new Map<number, typeof userList>());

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
					next: (result: any) => {
						updateState(store, '[Contacts] Пользователи', {
							users: result.data?.users ?? [],
							loading: false,
						});
					},
					error: () => {
						updateState(store, '[Contacts] Пользователи Ошибка', {
							users: [],
							loading: false,
						});
					},
				});
			},

			loadPartners() {
				patchState(store, { loading: true });

				contactsUseCase.execute().subscribe({
					next: (partners: Partner[]) => {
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
