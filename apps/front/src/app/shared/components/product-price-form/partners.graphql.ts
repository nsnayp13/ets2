import { gql } from 'apollo-angular';

// GraphQL запрос для получения всех партнеров
export const GET_PARTNERS_QUERY = gql`
	query Partners {
		partner_partner {
			id
			title
		}
	}
`;

// GraphQL запрос для поиска партнеров с лимитом
export const SEARCH_PARTNERS_QUERY = gql`
	query SearchPartners($searchTerm: String!, $limit: Int!) {
		partner_partner(
			where: { title: { _ilike: $searchTerm } }
			limit: $limit
			order_by: { title: asc }
		) {
			id
			title
		}
	}
`;

// GraphQL запрос для получения партнера по ID
export const GET_PARTNER_BY_ID_QUERY = gql`
	query GetPartnerById($id: Int!) {
		partner_partner(where: { id: { _eq: $id } }) {
			id
			title
		}
	}
`;

// Типы для GraphQL ответа
export interface PartnerPartner {
	id: number;
	title: string;
}

export interface PartnersResponse {
	partner_partner: PartnerPartner[];
}

// Конфигурация для GraphQL запроса партнеров (предзагрузка)
export const PARTNERS_GQL_CONFIG = {
	query: GET_PARTNERS_QUERY,
	dataKey: 'partner_partner',
	dataMapper: (data: PartnersResponse) => {
		const partners = data.partner_partner || [];
		return partners
			.map((partner: PartnerPartner) => ({
				value: partner.id.toString(),
				label: partner.title,
			}))
			.sort((a, b) => a.label.localeCompare(b.label, 'ru')); // Сортируем по алфавиту
	},
};

// Конфигурация для GraphQL поиска партнеров
export const PARTNERS_SEARCH_GQL_CONFIG = {
	query: SEARCH_PARTNERS_QUERY,
	dataKey: 'partner_partner',
	searchQuery: SEARCH_PARTNERS_QUERY,
	searchVariables: (searchTerm: string) => ({
		searchTerm: `%${searchTerm}%`, // Добавляем % для ILIKE поиска
		limit: 10, // Лимит результатов
	}),
	dataMapper: (data: PartnersResponse) => {
		const partners = data.partner_partner || [];
		return partners.map((partner: PartnerPartner) => ({
			value: partner.id.toString(),
			label: partner.title,
		}));
		// Не сортируем, так как сортировка уже в GraphQL запросе
	},
};

// Конфигурация для получения партнера по ID
export const PARTNER_BY_ID_GQL_CONFIG = {
	query: GET_PARTNER_BY_ID_QUERY,
	dataKey: 'partner_partner',
	dataMapper: (data: PartnersResponse) => {
		const partners = data.partner_partner || [];
		return partners.map((partner: PartnerPartner) => ({
			value: partner.id.toString(),
			label: partner.title,
		}));
	},
};
