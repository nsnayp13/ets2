import { gql } from 'apollo-angular';

/** Активные ключи внешнего API (последний isApi-токен), если у аккаунта apiEnabled */
export const GET_EXT_API_TOKEN = gql`
	query ExtApiToken {
		extApiToken {
			access
			secret
		}
	}
`;
