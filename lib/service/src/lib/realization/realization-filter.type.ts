import { Period } from '@ets/types/ts';
import { RealizationProductFilterType } from './realization-product-filter.type';

export interface RealizationFilterType extends RealizationProductFilterType {
	id?: number;
	period?: [Date, Date];
	/** Период по enum (разрешается в [Date, Date] через PeriodService.toDate); при наличии приоритет над period */
	periodType?: Period;
	onlyWorkDays?: boolean;
	docName?: string;
	clientIds?: number[];
	contractorIds?: number[];
	excludeContractorIds?: number[];
	excludeCompanyIds?: number[];
}
