import { RealizationFilterInterface } from './realization.interface';
import { GroupBy } from '../enums';

export interface RealizationSummaryFilterInterface extends RealizationFilterInterface {
	groupBy?: GroupBy[];
}
