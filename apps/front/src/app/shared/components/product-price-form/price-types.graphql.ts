import { gql } from '@apollo/client';

// GraphQL запрос для получения типов цен
export const PRICE_TYPES_QUERY = gql`
	query PriceTypes {
		prdt_price_type {
			id
			name
		}
	}
`;

// Интерфейс для ответа
export interface PriceTypesResponse {
	prdt_price_type: Array<{
		id: number;
		name: string;
	}>;
}

// Конфигурация для поиска типов цен
export const PRICE_TYPES_GQL_CONFIG = {
	searchQuery: PRICE_TYPES_QUERY,
	searchVariables: () => ({}), // Запрос не требует переменных
	dataMapper: (data: PriceTypesResponse) =>
		data.prdt_price_type.map(type => ({
			value: type.id,
			label: type.name,
		})),
};

// Конфигурация для получения типа по ID
export const PRICE_TYPE_BY_ID_GQL_CONFIG = {
	query: PRICE_TYPES_QUERY,
	dataMapper: (data: PriceTypesResponse) =>
		data.prdt_price_type.map(type => ({
			value: type.id,
			label: type.name,
		})),
};
