import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Partner, User } from '../../../../../../../common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { UsersGraphqlService } from '../../../../core/graphql/users/users.graphql';
import { ContactsUseCase } from './contacts.use-case';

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
		usersWithPartners: computed(() => {
			const partnersMap = new Map(partners().map(p => [p.id, p]));

			return users().map(user => ({
				...user,
				partner: user.partnerId ? partnersMap.get(user.partnerId.toString()) : undefined,
			}));
		}),
	})),

	withMethods(store => {
		const usersGraphqlService = inject(UsersGraphqlService);
		const contactsUseCase = inject(ContactsUseCase);

		return {
			loadUsers() {
				// patchState(store, { loading: true });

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
);
