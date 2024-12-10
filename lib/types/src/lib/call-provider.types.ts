export type CallProviderResponse = {
  id: number,
  name: string,
}

export type CallProvidersState = {
  id?: number;
  callProviders: CallProviderResponse[]
}
