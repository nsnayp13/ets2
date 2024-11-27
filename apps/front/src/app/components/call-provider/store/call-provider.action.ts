import { createAction, props } from '@ngrx/store';
import { CallProvider } from '@ets/types';


export enum CallProviderActions {
  loadCallProviders = 'LOAD_CALL_PROVIDERS',
}

export const loadCallProviders = createAction(CallProviderActions.loadCallProviders);

export const loadCallProvidersSuccess = createAction(
  '[CallProvider] Load CallProvider Success',
  props<{ callProviders: CallProvider[] }>()
);

export const addCallProvider = createAction(
  '[CallProvider] Add CallProvider',
  props<{ CallProvider: CallProvider }>()
);

export const updateCallProvider = createAction(
  '[CallProvider] Update CallProvider',
  props<{ callProvider: CallProvider }>()
);

export const deleteCallProvider = createAction(
  '[CallProvider] Delete CallProvider',
  props<{ id: number }>()
);

