import { gql } from 'apollo-angular';

/**
 * Запрос контекста бонусной программы для текущего аккаунта.
 * Возвращает: подключена ли программа, доступное количество баллов.
 */
export const GET_LOYALTY_ACCOUNT_CTX = gql`
	query GetLoyaltyAccountCtx {
		loyaltyAccountCtx {
			hasLoyalty
			availablePoints
		}
	}
`;
