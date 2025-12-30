import { gql } from '@apollo/client';

// GraphQL запрос для получения всех типов цен
export const GET_PRICE_TYPES_CONSTRAINT_QUERY = gql`
	query GetPriceTypes {
		priceTypes {
			id
			name
			visible
		}
	}
`;

// Интерфейс для ответа
export interface PriceTypesConstraintResponse {
	priceTypes: Array<{
		id: number;
		name?: string;
		visible: boolean;
	}>;
}
