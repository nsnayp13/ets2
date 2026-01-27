import { IDNumber } from '../../base-types';

export type DepartmentMapID = IDNumber;

/**
 * Тип для создания DepartmentMap
 * Используется в Service и имплементируется в GraphQL Input
 */
export type DepartmentMapCreateType = {
	fromId: number;
	toId: number;
	srok: number;
	coef?: number;
	airTimeframe?: number | null;
	airPrice?: number | null;
	active?: boolean;
	airActive?: boolean;
};

/**
 * Тип для обновления DepartmentMap
 * Используется в Service и имплементируется в GraphQL Input
 */
export type DepartmentMapUpdateType = Partial<DepartmentMapCreateType> & { id: DepartmentMapID };

/**
 * Тип для фильтрации DepartmentMap
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type DepartmentMapFilterType = {
	ids?: DepartmentMapID[];
	fromId?: number;
	toId?: number;
	fromIds?: number[];
	toIds?: number[];
	active?: boolean;
	airActive?: boolean;
};

/**
 * Тип для сохранения направлений от одного DepartmentFrom ко всем остальным
 */
export type DepartmentMapSaveDirectionsType = {
	fromId: number;
	directions: Array<{
		toId: number;
		srok: number;
		coef?: number;
		airTimeframe?: number | null;
		airPrice?: number | null;
		active?: boolean;
		airActive?: boolean;
	}>;
};
