import { createAction, props } from '@ngrx/store';
import { UserResponse } from '@ets/types';

export enum UserActions {
  loadUsers = 'LOAD_USER',
  loadUsersSuccess = 'LOAD_USER_SUCCESS',
}

export const loadUsers = createAction(UserActions.loadUsers);

export const loadUsersSuccess = createAction(
  UserActions.loadUsersSuccess,
  props<{ users: UserResponse[] }>()
);

export const addUser = createAction(
  '[User] Add User',
  props<{ user: UserResponse }>()
);

export const updateUser = createAction(
  '[User] Update User',
  props<{ user: UserResponse }>()
);

export const deleteUser = createAction(
  '[User] Delete User',
  props<{ id: number }>()
);
