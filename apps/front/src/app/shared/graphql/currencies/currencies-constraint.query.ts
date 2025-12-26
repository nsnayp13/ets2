import { gql } from '@apollo/client';

// GraphQL запрос для получения всех валют
export const GET_CURRENCIES_CONSTRAINT_QUERY = gql`
	query GetCurrencies {
		currencies {
			code
			name
			rate
			currencyCode
		}
	}
`;

// Интерфейс для ответа
export interface CurrenciesConstraintResponse {
	currencies: Array<{
		code: string;
		name?: string;
		rate: number;
		currencyCode: number;
	}>;
}
