import { gql } from 'apollo-angular';

/** Новая пара ключей внешнего API; предыдущие isApi-токены аккаунта удаляются */
export const REGENERATE_EXT_API_TOKEN = gql`
	mutation RegenerateExtApiToken {
		regenerateExtApiToken {
			access
			secret
		}
	}
`;
