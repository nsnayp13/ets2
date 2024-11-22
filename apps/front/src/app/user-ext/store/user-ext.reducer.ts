import { createReducer, on } from '@ngrx/store';
import * as UserExtActions from './user-ext.actions';
import { User, UserExt } from '@ets/types';
import { UserActions } from './user-ext.actions';

export interface State {
  userExts: UserExt[];
  users: User[];
}

export const initialState: State = {
  userExts: [],
  users: [],
};

export const userExtReducer = createReducer(
  initialState,
  on(UserExtActions.loadUserExtsSuccess, (state, { userExts }) => ({
    ...state,
    userExts,
  })),
  on(UserExtActions.addUserExt, (state, { userExt }) => ({
    ...state,
    userExts: [...state.userExts, userExt],
  })),
  on(UserExtActions.updateUserExt, (state, { userExt }) => ({
    ...state,
    userExts: state.userExts.map((ue) =>
      ue.id === userExt.id ? userExt : ue
    ),
  })),
  on(UserExtActions.deleteUserExt, (state, { id }) => ({
    ...state,
    userExts: state.userExts.filter((ue) => ue.id !== id),
  })),
);
