import { gql } from '@apollo/client';
import { UserExtOption, PartnerOption } from './user-form.interface';

// GraphQL запросы
export const GET_USERS = gql`
	query Users {
		mngr_user {
			id
			name
			last_name
			partner_id
			position
			active
			user_exts {
				id
				ext
				provider_id
			}
		}
	}
`;

export const GET_USER_EXTS = gql`
	query UserExts {
		mngr_user_ext {
			id
			ext
			provider_id
		}
	}
`;

export const GET_USER_BY_ID = gql`
	query GetUser($id: Int!) {
		mngr_user(where: { id: { _eq: $id } }) {
			id
			name
			last_name
			partner_id
			position
			active
			user_exts {
				id
				ext
				provider_id
			}
		}
	}
`;

// Интерфейсы для ответов GraphQL
export interface UsersResponse {
	mngr_user: Array<{
		id: number;
		name: string;
		last_name: string;
		partner_id: number | null;
		position: string;
		active: boolean;
		user_exts: Array<{
			id: number;
			ext: string;
			provider_id: number | null;
		}>;
	}>;
}

export interface UserExtsResponse {
	mngr_user_ext: Array<{
		id: number;
		ext: string;
		provider_id: number | null;
	}>;
}

// Интерфейс для ответа CallProvider
export interface CallProviderResponse {
	cstmr_call_provider: Array<{
		id: number;
		name: string;
	}>;
}

// Конфигурация для поиска пользователей
export const USERS_SEARCH_GQL_CONFIG = {
	searchQuery: GET_USERS,
	searchVariables: (searchTerm: string) => ({
		searchTerm,
	}),
	dataMapper: (data: UsersResponse): PartnerOption[] => {
		return data.mngr_user.map(user => ({
			value: user.id.toString(),
			label: `${user.name} ${user.last_name}`,
		}));
	},
};

// Конфигурация для поиска расширений пользователя
export const USER_EXTS_SEARCH_GQL_CONFIG = {
	searchQuery: GET_USER_EXTS,
	searchVariables: (searchTerm: string) => ({
		searchTerm,
	}),
	dataMapper: (data: UserExtsResponse): UserExtOption[] => {
		return data.mngr_user_ext.map(ext => ({
			value: ext.id.toString(),
			label: ext.ext,
		}));
	},
};

// Конфигурация для получения пользователя по ID
export const USER_BY_ID_GQL_CONFIG = {
	query: GET_USER_BY_ID,
	dataMapper: (data: UsersResponse): PartnerOption[] => {
		return data.mngr_user.map(user => ({
			value: user.id.toString(),
			label: `${user.name} ${user.last_name}`,
		}));
	},
};

// Конфигурация для получения расширения пользователя по ID
export const USER_EXT_BY_ID_GQL_CONFIG = {
	query: GET_USER_EXTS,
	dataMapper: (data: UserExtsResponse): UserExtOption[] => {
		return data.mngr_user_ext.map(ext => ({
			value: ext.id.toString(),
			label: ext.ext,
		}));
	},
};
