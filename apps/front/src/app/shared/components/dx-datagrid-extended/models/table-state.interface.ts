import { Period } from '@ets/types/period';

/**
 * Состояние таблицы, сохраненное на бэкенде
 */
export interface TableState {
	id: number;
	name: string;
	tableName: string;
	dxState: string; // JSON string with DevExtreme state
	dateSuggestType?: Period | null;
	shared: boolean;
	dateCreate: Date;
	userId: number;
}

/**
 * Input для сохранения нового состояния
 */
export interface SaveTableStateInput {
	tableName: string;
	name: string;
	dxState: string; // JSON string with DevExtreme state
	dateSuggestType?: Period | null;
	shared?: boolean;
}

/**
 * Фильтр для получения состояний
 */
export interface TableStateFilter {
	tableName?: string;
	shared?: boolean;
}
