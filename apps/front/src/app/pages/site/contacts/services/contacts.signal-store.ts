import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Partner, User } from '../../../../../../../common/back-gql/graphql';
import { PartnerGraphqlService } from '../../../../core/graphql/users/users.graphql';
import { ContactsUseCase } from './contacts.use-case';

// Define the state interface for type safety
interface ContactsState {
	users: User[];
	partners: Partner[];
	loading: boolean;
}

export const ContactsStore = signalStore(
	{ providedIn: 'root' },
	// === 1. State ===
	withState<ContactsState>({
		users: [],
		partners: [],
		loading: false,
	}),

	// === 2. Computed ===
	withComputed(({ users, partners }) => ({
		usersWithPartners: computed(() => {
			console.log('выполняется');

			const partnersMap = new Map(partners().map(p => [p.id, p]));

			console.log('partnersMap', partnersMap);
			return users().map(user => ({
				...user,
				partner: user.partnerId ? partnersMap.get(user.partnerId.toString()) : undefined,
			}));
		}),
	})),

	// === 3. Methods ===
	withMethods(store => {
		console.log('withMethods', withMethods);

		const partnerGraphqlService = inject(PartnerGraphqlService);
		const contactsUseCase = inject(ContactsUseCase);

		return {
			loadUsers() {
				console.log('loadUsers called');

				patchState(store, { loading: true });

				partnerGraphqlService.getUsers().subscribe({
					next: (result: any) => {
						console.log('Users:', result.data?.users);
						patchState(store, { users: result.data?.users ?? [], loading: false });
					},
					error: () => {
						patchState(store, { users: [], loading: false });
					},
				});
			},

			loadPartners() {
				console.log('loadPartners called');

				patchState(store, { loading: true });

				contactsUseCase.execute().subscribe({
					next: (partners: Partner[]) => {
						console.log('Users:', partners);
						patchState(store, { partners, loading: false });
					},
					error: () => {
						patchState(store, { partners: [], loading: false });
					},
				});
			},

			loadAll() {
				console.log('loadAll called');

				this.loadUsers();
				this.loadPartners();
			},
		};
	}),
);
