import { gql } from 'apollo-angular';
import { SectionOutput } from '@common/back-gql/graphql';

// GraphQL запрос для получения всех секций
export const GET_SECTIONS_QUERY = gql`
	query Sections {
		sections {
			id
			title
		}
	}
`;

// GraphQL запрос для получения секции по ID
export const GET_SECTION_BY_ID_QUERY = gql`
	query GetSectionById($id: Int!) {
		section(id: $id) {
			id
			title
		}
	}
`;

// Типы для GraphQL ответа из @common
export type SectionsResponse = {
	sections: SectionOutput[];
};

export type SectionByIdResponse = {
	section: SectionOutput | null;
};
