import { CallProvider } from '@ets/types';

type CallProviderSelectors = {
  callProvider: CallProvider[]
}

export const selectCallProvider = (state: any) => state ?? []
