import { createAction, props } from '@ngrx/store';
import { UserExtResponse } from '@ets/types';

export enum UserExtActions {
  loadUserExts = 'LOAD_USER_EXT',
  loadUserExtsSuccess = 'LOAD_USER_EXT_SUCCESS',

  addUserExt = 'ADD_USER_EXT',
  addUserExtSuccess = 'ADD_USER_EXT_SUCCESS',
  addUserExtFailure = 'ADD_USER_EXT_FAILURE',

  updateUserExt = 'UPDATE_USER_EXT',
  updateUserExtSuccess = 'UPDATE_USER_EXT_SUCCESS',
  updateUserExtFailure = 'UPDATE_USER_EXT_FAILURE',

  deleteUserExt = 'DELETE_USER_EXT',
  deleteUserExtSuccess = 'DELETE_USER_EXT_SUCCESS',
  deleteUserExtFailure = 'DELETE_USER_EXT_FAILURE',
}

export const loadUserExts = createAction(UserExtActions.loadUserExts);

export const loadUserExtsSuccess = createAction(UserExtActions.loadUserExtsSuccess,
  props<{ userExts: UserExtResponse[] }>()
);

export const addUserExt = createAction(
  UserExtActions.addUserExt,
  props<{ userExt: UserExtResponse }>()
);
export const addUserExtSuccess = createAction(
  UserExtActions.addUserExtSuccess, props<{ userExt: UserExtResponse }>()
);
export const addUserExtFailure = createAction(
  UserExtActions.addUserExtFailure, props<{ error: any }>()
);

export const updateUserExt = createAction(
  UserExtActions.updateUserExt,
  props<{ id: number, userExt: UserExtResponse }>()
);
export const updateUserExtSuccess = createAction(
  UserExtActions.updateUserExtSuccess, props<{ userExt: UserExtResponse }>()
);
export const updateUserExtFailure = createAction(
  UserExtActions.updateUserExtFailure, props<{ error: any }>()
);

export const deleteUserExt = createAction(
  UserExtActions.deleteUserExt,
  props<{ id: number }>()
);
export const deleteUserExtSuccess = createAction(
  UserExtActions.deleteUserExtSuccess, props<{ id: number }>()
);
export const deleteUserExtFailure = createAction(
  UserExtActions.deleteUserExtFailure, props<{ error: any }>()
);
