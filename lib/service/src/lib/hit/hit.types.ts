import { IDNumber } from '../base-types';

export type HitID = IDNumber;

/**
 * Тип для фильтрации Hit
 * Используется в Repository и имплементируется в GraphQL Input
 */
export type HitFilterType = {
	ids?: HitID[];
	accountIds?: number[];
	clientIds?: number[];
	productIds?: number[];
	period?: [Date, Date];
	isManager?: boolean;
	anchorHitId?: HitID;
};
