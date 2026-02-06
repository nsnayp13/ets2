import { gql } from 'apollo-angular';

/** Запрос одного клиента по id (для отображения выбранного в lookup) */
export const GET_CLIENT_LOOKUP = gql`
	query GetClientLookup($id: Int!) {
		client(id: $id) {
			id
			company {
				name
			}
			department {
				title
			}
			responsible {
				fullName
			}
		}
	}
`;

/** Список клиентов для lookup (company.name, responsible.fullName, department.title). Фильтр на бэке не по имени — фильтрация по названию на фронте. */
export const GET_CLIENTS_LOOKUP = gql`
	query GetClientsLookup($filter: ClientFilterInput) {
		clients(filter: $filter) {
			id
			company {
				name
			}
			department {
				title
			}
			responsible {
				fullName
			}
		}
	}
`;
