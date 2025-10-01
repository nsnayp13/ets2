import { gql } from '@apollo/client';

// GraphQL запрос для получения провайдеров звонков
export const GET_CALL_PROVIDERS = gql`
	query CallProvider {
		cstmr_call_provider {
			id
			name
		}
	}
`;

// Интерфейс для ответа GraphQL
export interface CallProvidersResponse {
	cstmr_call_provider: Array<{
		id: number;
		name: string;
	}>;
}

// Конфигурация для получения провайдеров звонков
export const CALL_PROVIDERS_GQL_CONFIG = {
	query: GET_CALL_PROVIDERS,
	dataMapper: (data: CallProvidersResponse): { value: string | number; label: string }[] => {
		return data.cstmr_call_provider.map(provider => ({
			value: provider.id,
			label: provider.name,
		}));
	},
};
