import { Period } from '@ets/types/period';

/**
 * @description Поиск по `HitEntity`
 * */
export type HitFilterType = {
	ids?: number[];
	productIds?: number[];
	accountIds?: number[];
	brandIds?: number[];
	period?: [Date, Date] | Period;
};
