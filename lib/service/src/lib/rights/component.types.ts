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
 * Сохранение прав: список componentId, для которых должна быть связь (запись).
 * Наличие записи = право. Нет в списке = запись удаляем.
 */
export type ComponentUserRightsSaveType = {
	userId: number;
	componentIds: number[];
};

export type ComponentRoleRightsSaveType = {
	roleId: number;
	componentIds: number[];
};

export type ComponentUpdateType = {
	id: number;
	name?: string;
	title?: string | null;
	desc?: string | null;
};
