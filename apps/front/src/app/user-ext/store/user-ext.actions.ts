import { createAction, props } from '@ngrx/store';
import { User, UserExt } from '@ets/types';

export enum UserExtActions {
  loadUserExts = 'LOAD_USEREXT',
}

export const loadUserExts = createAction(UserExtActions.loadUserExts);

export const loadUserExtsSuccess = createAction(
  '[UserExt] Load UserExts Success',
  props<{ userExts: UserExt[] }>()
);

export const addUserExt = createAction(
  '[UserExt] Add UserExt',
  props<{ userExt: UserExt }>()
);

export const updateUserExt = createAction(
  '[UserExt] Update UserExt',
  props<{ userExt: UserExt }>()
);

export const deleteUserExt = createAction(
  '[UserExt] Delete UserExt',
  props<{ id: number }>()
);
