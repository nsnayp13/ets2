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

export const updateUserExt = createAction(
  '[UserExt] Update UserExt',
  props<{ userExt: UserExtResponse }>()
);

export const deleteUserExt = createAction(
  '[UserExt] Delete UserExt',
  props<{ id: number }>()
);
