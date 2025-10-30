import { IDNumber } from '../base-types';

export type ItemID = IDNumber;

/**
 * Тип для фильтрации Item
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type ItemFilterType = {
	ids?: ItemID[];
	clientIds?: number[];
	isInOrder?: boolean;
	orderIds?: number[];
};
