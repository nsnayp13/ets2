import { gql } from '@apollo/client';

// Получение всех user-ext через Hasura
export const GET_USER_EXTS_HASURA = gql`
	query GetUserExts($userId: Int) {
		mngr_user_ext(where: { user_id: { _eq: $userId } }) {
			id
			ext
			provider_id
			user_id
		}
	}
`;

// Получение списка провайдеров
export const GET_CALL_PROVIDERS = gql`
	query CallProviders {
		cstmr_call_provider {
			id
			name
		}
	}
`;

// Интерфейсы
export interface UserExtResponse {
	id: number;
	ext: string | null;
	provider_id: number;
	user_id: number;
}

export interface GetUserExtsResponse {
	mngr_user_ext: UserExtResponse[];
}

export interface CallProviderResponse {
	id: number;
	name: string;
}

export interface GetCallProvidersResponse {
	cstmr_call_provider: CallProviderResponse[];
}
