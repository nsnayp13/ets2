import { createReducer, on } from '@ngrx/store';
import * as UserExtActions from './user-ext.actions';
import { UserExt } from '@ets/types';

export interface State {
  userExts: UserExt[];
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
  // on(UserExtActions.addUserExt, (state, { userExt }) => ({
  //   ...state,
  //   userExts: [...state.userExts, userExt],
  // })),
  // on(UserExtActions.updateUserExt, (state, { userExt }) => ({
  //   ...state,
  //   userExts: state.userExts.map((ue) =>
  //     ue.id === userExt.id ? userExt : ue
  //   ),
  // })),
  // on(UserExtActions.deleteUserExt, (state, { id }) => ({
  //   ...state,
  //   userExts: state.userExts.filter((ue) => ue.id !== id),
  // })),
);
