import { gql } from 'apollo-angular';

/** Запрос списка секций (section) для StatMonitor KPI — по примеру departments */
export const GET_SECTIONS_QUERY = gql`
	query Sections {
		sections {
			id
			title
		}
	}
`;

export type SectionForStatMonitor = { id: number; title?: string | null };
