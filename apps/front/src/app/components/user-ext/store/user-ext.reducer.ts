import { createReducer, on } from '@ngrx/store';
import * as UserExtActions from './user-ext.actions';
import { UserExtResponse } from '@ets/types';
import { updateUserExt } from './user-ext.actions';

export interface State {
  userExts: UserExtResponse[];
}

export const initialState: State = {
  userExts: [],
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
  on(updateUserExt, (state, {id, userExt }) => ({
    ...state,
    userExts: state.userExts.map((ue) =>
      ue.id === id ? Object.assign({}, ue, userExt, { id: id }) : ue
    ),
  })),
  on(UserExtActions.deleteUserExt, (state, { id }) => ({
    ...state,
    userExts: state.userExts.filter((ue) => ue.id !== id),
  })),
);
