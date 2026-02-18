import { IDNumber } from '../base-types';

export type ComponentID = IDNumber;

/**
 * Тип для фильтрации Component
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type ComponentFilterType = {
	ids?: ComponentID[];
	moduleId?: number;
	name?: string;
};

/**
 * Тип для сохранения прав пользователя на компоненты
 */
export type ComponentUserRightsSaveType = {
	userId: number;
	componentRights: Array<{
		componentId: number;
		read: boolean;
		write: boolean;
	}>;
};
