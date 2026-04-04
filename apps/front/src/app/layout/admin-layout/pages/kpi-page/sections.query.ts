import { gql } from 'apollo-angular';

/**
 * Секции + иерархия + руководитель + менеджеры KPI внутри каждой секции (один запрос для оргкарты и списка карточек).
 */
export const GET_SECTIONS_QUERY = gql`
	query Sections {
		sections {
			id
			title
			parentId
			headUser {
				id
				name
				lastName
				photoFile {
					filepath
				}
			}
			users {
				id
				fullName
				lastName
				name
				secondName
				photoFile {
					filepath
				}
			}
		}
	}
`;

export type KpiSectionHeadGql = {
	id: number;
	name?: string | null;
	lastName?: string | null;
	photoFile?: { filepath?: string | null } | null;
};

export type KpiSectionUserGql = {
	id: number;
	fullName?: string | null;
	lastName?: string | null;
	name?: string | null;
	secondName?: string | null;
	photoFile?: { filepath?: string | null } | null;
};

export type SectionForStatMonitor = {
	id: number;
	title?: string | null;
	parentId?: number | null;
	headUser?: KpiSectionHeadGql | null;
	users: KpiSectionUserGql[];
};
