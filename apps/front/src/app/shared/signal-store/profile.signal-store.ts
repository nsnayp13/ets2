import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { ProfileUseCase } from '../use-cases/profile.use-case';
import { ProfileModel } from '@common/back-gql/graphql';
import { ApolloQueryResult } from '@apollo/client/core';

interface ProfileState {
	profile: ProfileModel[];
	loading: boolean;
}

export const ProfileStore = signalStore(
	{ providedIn: 'root' },

	withState<ProfileState>({
		profile: [],
		loading: false,
	}),

	withDevtools('ProfileStore'),

	withMethods(store => {
		const profileUseCase = inject(ProfileUseCase);

		return {
			loadProfile() {
				patchState(store, { loading: true });

				profileUseCase.execute().subscribe({
					next: (result: ApolloQueryResult<{ profile: ProfileModel }>) => {
						updateState(store, '[Profile] Поиск в header', {
							profile: result.data?.profile ? [result.data.profile] : [],
							loading: false,
						});
					},
					error: () => {
						updateState(store, '[Profile] Поиск в header Ошибка', {
							profile: [],
							loading: false,
						});
					},
				});
			},

			loadAll() {
				this.loadProfile();
			},
		};
	}),

	withHooks(store => ({
		onInit: () => {
			store.loadAll();
		},
	})),
);
