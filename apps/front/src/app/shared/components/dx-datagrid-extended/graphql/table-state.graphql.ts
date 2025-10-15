import { gql } from 'apollo-angular';

/**
 * Получить все сохраненные состояния для таблицы
 */
export const GET_TABLE_STATES = gql`
	query GetTableStates($filter: UserTableFilterFilterInput!) {
		tableStates(filter: $filter) {
			id
			name
			tableName
			dxState
			dateSuggestType
			shared
			dateCreate
			userId
		}
	}
`;

/**
 * Сохранить новое состояние таблицы
 */
export const SAVE_TABLE_STATE = gql`
	mutation SaveTableState($input: UserTableFilterCreateInput!) {
		saveTableState(input: $input) {
			id
			name
			tableName
			dxState
			dateSuggestType
			shared
			dateCreate
			userId
		}
	}
`;

/**
 * Удалить состояние таблицы
 */
export const DELETE_TABLE_STATE = gql`
	mutation DeleteTableState($id: Int!) {
		deleteTableState(id: $id)
	}
`;
