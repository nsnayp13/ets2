import { createAction, props } from '@ngrx/store';
import { CallProviderResponse } from '@ets/types';


export enum CallProviderActions {
  loadCallProviders = 'LOAD_CALL_PROVIDERS',
}

export const loadCallProviders = createAction(CallProviderActions.loadCallProviders);

export const loadCallProvidersSuccess = createAction(
  '[CallProvider] Load CallProvider Success',
  props<{ callProviders: CallProviderResponse[] }>()
);

export const addCallProvider = createAction(
  '[CallProvider] Add CallProvider',
  props<{ CallProvider: CallProviderResponse }>()
);

export const updateCallProvider = createAction(
  '[CallProvider] Update CallProvider',
  props<{ callProvider: CallProviderResponse }>()
);

export const deleteCallProvider = createAction(
  '[CallProvider] Delete CallProvider',
  props<{ id: number }>()
);

