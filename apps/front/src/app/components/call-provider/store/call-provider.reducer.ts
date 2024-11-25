import { createReducer, on } from '@ngrx/store';
import { CallProvider } from '@ets/types';
import { CallProviderActions } from './call-provider.action';

export interface State {
  callProviders: CallProvider[];
}

export const initialState: State = {
  callProviders: [],
};

export const callProviderReducer = createReducer(
  initialState,
  // on(CallProviderActions.loadCallProvidersSuccess, (state, { callProviders }) => ({
  //   ...state,
  //   callProviders,
  // })),
  // on(CallProviderActions.addCallProvider, (state, { callProvider }) => ({
  //   ...state,
  //   callProviders: [...state.callProviders, callProvider],
  // })),
  // on(CallProviderActions.updateCallProvider, (state, { callProvider }) => ({
  //   ...state,
  //   callProviders: state.CallProviders.map((ue) =>
  //     ue.id === CallProvider.id ? callProvider : ue
  //   ),
  // })),
  // on(CallProviderActions.deleteCallProvider, (state, { id }) => ({
  //   ...state,
  //   callProviders: state.callProviders.filter((ue) => ue.id !== id),
  // })),
);

