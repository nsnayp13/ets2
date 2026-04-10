import { gql } from 'apollo-angular';
import { CallProviderOutput } from '@common/back-gql/graphql';

export const GET_CALL_PROVIDERS_QUERY = gql`
	query CallProviders {
		callProviders {
			id
			name
		}
	}
`;

export const GET_CALL_PROVIDER_BY_ID_QUERY = gql`
	query GetCallProviderById($id: Int!) {
		callProvider(id: $id) {
			id
			name
		}
	}
`;

export type CallProvidersResponse = {
	callProviders: CallProviderOutput[];
};

export type CallProviderByIdResponse = {
	callProvider: CallProviderOutput | null;
};
