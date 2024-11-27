import { createAction, props } from '@ngrx/store';
import { User } from '@ets/types';

export enum UserActions {
  loadUsers = 'LOAD_USER',
  loadUsersSuccess = 'LOAD_USER_SUCCESS',
}

export const loadUsers = createAction(UserActions.loadUsers);

export const loadUsersSuccess = createAction(
  UserActions.loadUsersSuccess,
  props<{ users: User[] }>()
);

export const addUser = createAction(
  '[User] Add User',
  props<{ user: User }>()
);

export const updateUser = createAction(
  '[User] Update User',
  props<{ user: User }>()
);

export const deleteUser = createAction(
  '[User] Delete User',
  props<{ id: number }>()
);
