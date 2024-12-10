import { createReducer, on } from '@ngrx/store';
import * as CallProviderActions from './call-provider.action';
import { CallProviderResponse } from '@ets/types';

export interface State {
  callProviders: CallProviderResponse[];
}

export const initialState: State = {
  callProviders: [],
};

export const callProviderReducer = createReducer(
  initialState,
  on(CallProviderActions.loadCallProvidersSuccess, (state, { callProviders }) => ({
    ...state,
    callProviders,
  })),
  // on(CallProviderActions.addCallProvider, (state, { callProvider }) => ({
  //   ...state,
  //   callProviders: [...state.callProviders, callProvider],
  // })),
  // on(CallProviderActions.updateCallProvider, (state, { callProvider }) => ({
  //   ...state,
  //   callProviders: state.callProviders.map((value) =>
  //     value.id === callProvider.id ? callProvider : value
  //   ),
  // })),
  // on(CallProviderActions.deleteCallProvider, (state, { id }) => ({
  //   ...state,
  //   callProviders: state.callProviders.filter((value) => value.id !== id),
  // })),
);
