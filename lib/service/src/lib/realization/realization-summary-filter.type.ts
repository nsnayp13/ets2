import { RealizationFilterType } from './realization-filter.type';
import { GroupBy } from '@ets/types/ts';
import { UserFilterType } from '../user/user.interface';
import { ClientFilterType } from '../client/client.interface';

export interface RealizationSummaryFilterType extends RealizationFilterType {
	groupBy?: GroupBy[];
	/** Минимальная сумма по группе (применяется через HAVING после группировки) */
	minSum?: number;
	/** Максимальная сумма по группе (применяется через HAVING после группировки) */
	maxSum?: number;
	/** Фильтр по авторам через логику UserRepository.filter; перед запросом разрешается в authorIds */
	userFilter?: UserFilterType;
	/** Фильтр по клиентам через логику ClientRepository.filter; перед запросом разрешается в clientIds */
	clientFilter?: ClientFilterType;
}
