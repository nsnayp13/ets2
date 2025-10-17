import { Period } from '@ets/types/period';

/**
 * Поля UserTableFilter для использования в резолверах
 */
export type UserTableFilterFields = {
	id: number;
	dateCreate: Date;
	tableName: string;
	name: string;
	dateSuggestType?: Period | null;
	filter: string; // JSON строка с состоянием DevExtreme
	shared: boolean;
	userId: number;
};

/**
 * Фильтр для поиска состояний таблиц
 */
export type UserTableFilterFilterType = {
	tableName?: string;
	userId?: number;
	shared?: boolean;
};
