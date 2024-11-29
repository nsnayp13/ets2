import { createReducer, on } from '@ngrx/store';
import * as UserActions from './user.actions';
import { UserResponse } from '@ets/types';

export interface State {
  users: UserResponse[];
}

export const initialState: State = {
  users: [],
};

export const userReducer = createReducer(
  initialState,
  on(UserActions.loadUsersSuccess, (state, { users }) => ({
    ...state,
    users,
  })),
  // on(UserActions.addUser, (state, { user }) => ({
  //   ...state,
  //   users: [...state.users, user],
  // })),
  // on(UserActions.updateUser, (state, { user }) => ({
  //   ...state,
  //   users: state.users.map((ue) =>
  //     ue.id === user.id ? user : ue
  //   ),
  // })),
  // on(UserActions.deleteUser, (state, { id }) => ({
  //   ...state,
  //   users: state.users.filter((ue) => ue.id !== id),
  // })),
);
