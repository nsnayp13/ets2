import { computed, inject } from '@angular/core';
import {
	patchState,
	signalStore,
	withComputed,
	withHooks,
	withMethods,
	withState,
} from '@ngrx/signals';
import { DepartmentOutput, UserOutput } from '@common/back-gql/graphql';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { ContactsUseCase } from './contacts.use-case';
import { UsersGraphqlService } from '../../../../shared/graphql/users/users.graphql';

interface ContactsState {
	users: UserOutput[];
	departments: DepartmentOutput[];
	loading: boolean;
}

export const ContactsStore = signalStore(
	{ providedIn: 'root' },

	withState<ContactsState>({
		users: [],
		departments: [],
		loading: false,
	}),

	withDevtools('ContactsStore'),

	withComputed(({ users, departments }) => ({
		partnersWithUsers: computed(() => {
			const userList = users();
			const partnerList = departments();

			const usersByPartnerId = userList
				.filter(user => !!user.department?.id)
				.reduce((map, user) => {
					const key = Number(user.department?.id);

					const existing = map.get(key);
					if (existing) {
						existing.push(user);
					} else {
						map.set(key, [user]);
					}
					return map;
				}, new Map<number, UserOutput[]>());

			// Добавляем к партнёрам список пользователей
			return partnerList.map(department => ({
				...department,
				users: usersByPartnerId.get(Number(department.id)) ?? [],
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
					next: (departments: DepartmentOutput[]) => {
						updateState(store, '[Contacts] Партнеры', { departments, loading: false });
					},
					error: () => {
						updateState(store, '[Contacts] Партнеры Ошибка', {
							departments: [],
							loading: false,
						});
					},
				});
			},

			loadAll() {
				this.loadUsers();
				this.loadPartners();
			},

			// Методы для прямого обновления состояния (используются в resolver)
			setUsers(users: UserOutput[]) {
				updateState(store, '[Users] Пользователи (Resolver)', {
					users,
					loading: false,
				});
			},

			setDepartments(departments: DepartmentOutput[]) {
				updateState(store, '[Contacts] Партнеры (Resolver)', {
					departments,
					loading: false,
				});
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
