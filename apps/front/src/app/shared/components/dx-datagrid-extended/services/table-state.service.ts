import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map, Observable } from 'rxjs';
import { SaveTableStateInput, TableState, TableStateFilter } from '../models/table-state.interface';
import {
	DELETE_TABLE_STATE,
	GET_TABLE_STATES,
	SAVE_TABLE_STATE,
} from '../graphql/table-state.graphql';

@Injectable({
	providedIn: 'root',
})
export class TableStateService {
	private apollo = inject(Apollo);

	/**
	 * Получить все сохраненные состояния для таблицы
	 */
	getStates(filter: TableStateFilter): Observable<TableState[]> {
		return this.apollo
			.watchQuery<{ tableStates: TableState[] }>({
				query: GET_TABLE_STATES,
				variables: { filter },
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(map(result => result.data.tableStates));
	}

	/**
	 * Сохранить новое состояние таблицы
	 */
	saveState(input: SaveTableStateInput): Observable<TableState> {
		return this.apollo
			.mutate<{ saveTableState: TableState }>({
				mutation: SAVE_TABLE_STATE,
				variables: { input },
				refetchQueries: [
					{
						query: GET_TABLE_STATES,
						variables: { filter: { tableName: input.tableName } },
					},
				],
			})
			.pipe(
				map(result => {
					if (!result.data?.saveTableState) {
						throw new Error('Failed to save table state');
					}
					return result.data.saveTableState;
				}),
			);
	}

	/**
	 * Удалить состояние таблицы
	 */
	deleteState(id: number, tableName: string): Observable<boolean> {
		return this.apollo
			.mutate<{ deleteTableState: boolean }>({
				mutation: DELETE_TABLE_STATE,
				variables: { id },
				refetchQueries: [
					{
						query: GET_TABLE_STATES,
						variables: { filter: { tableName } },
					},
				],
			})
			.pipe(
				map(result => {
					if (result.data?.deleteTableState === undefined) {
						throw new Error('Failed to delete table state');
					}
					return result.data.deleteTableState;
				}),
			);
	}
}
