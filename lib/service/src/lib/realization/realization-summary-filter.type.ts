import { RealizationFilterType } from './realization-filter.type';
import { GroupBy } from '@ets/types/ts';
import { UserFilterType } from '../user/user.interface';

export interface RealizationSummaryFilterType extends RealizationFilterType {
	groupBy?: GroupBy[];
	/** Фильтр по авторам через логику UserRepository.filter; перед запросом разрешается в authorIds */
	userFilter?: UserFilterType;
}
