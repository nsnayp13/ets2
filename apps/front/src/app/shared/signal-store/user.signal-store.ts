import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withDevtools } from '@angular-architects/ngrx-toolkit';
import { ProfileModel, RoleFront } from '@common/back-gql/graphql';

export interface UserState {
	user: {
		id: number | null;
		accountId: number | null; // accountId из profile (дублирует id для ясности)
		email: string | null;
		role: RoleFront | null;
		userId: number | null; // userId из profile (ID пользователя UserEntity)
		componentRights: ProfileModel['componentRights'];
	} | null;
}

export const UserSignalStore = signalStore(
	{ providedIn: 'root' },
	withState<UserState>({
		user: null,
	}),
	withDevtools('UserSignalStore'),
	withMethods(store => ({
		setUser(user: UserState['user']) {
			patchState(store, { user });
		},
		clearUser() {
			patchState(store, { user: null });
		},
		setUserFromProfile(profile: ProfileModel) {
			patchState(store, {
				user: {
					id: profile.accountId,
					accountId: profile.accountId, // Сохраняем accountId отдельно для ясности
					email: profile.email,
					role: profile.role,
					userId: profile.userId ?? null,
					componentRights: profile.componentRights,
				},
			});
		},
	})),
);
