import { createAction, props } from '@ngrx/store';
import { UserExtResponse } from '@ets/types';

export enum UserExtActions {
  loadUserExts = 'LOAD_USEREXT',
}

export const loadUserExts = createAction(UserExtActions.loadUserExts);

export const loadUserExtsSuccess = createAction(
  '[UserExt] Load UserExts Success',
  props<{ userExts: UserExtResponse[] }>()
);

export const addUserExt = createAction(
  '[UserExt] Add UserExt',
  props<{ userExt: UserExtResponse }>()
);
export const addUserExtSuccess = createAction('[User] Add User Success', props<{ userExt: UserExtResponse }>());
export const addUserExtFailure = createAction('[User] Add User Failure', props<{ error: any }>());

export const updateUserExt = createAction(
  '[UserExt] Update UserExt',
  props<{ userExt: UserExtResponse }>()
);
export const updateUserExtSuccess = createAction('[User] Update User Success', props<{ userExt: UserExtResponse }>());
export const updateUserExtFailure = createAction('[User] Update User Failure', props<{ error: any }>());

export const deleteUserExt = createAction(
  '[UserExt] Delete UserExt',
  props<{ id: number }>()
);
export const deleteUserExtSuccess = createAction('[User] Delete User Success', props<{ id: number }>());
export const deleteUserExtFailure = createAction('[User] Delete User Failure', props<{ error: any }>());
