import { Period } from '@ets/types/ts';

/**
 * @description Поиск по `HitEntity`
 * */
export type HitFilterType = {
	ids?: number[];
	productIds?: number[];
	accountIds?: number[];
	brandIds?: number[];
	period?: [Date, Date] | Period;
	isManager?: boolean;
};
