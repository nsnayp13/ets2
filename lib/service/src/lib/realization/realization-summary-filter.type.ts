import { RealizationFilterType } from './realization-filter.type';
import { GroupBy } from '@ets/types/ts';

export interface RealizationSummaryFilterType extends RealizationFilterType {
	groupBy?: GroupBy[];
}
