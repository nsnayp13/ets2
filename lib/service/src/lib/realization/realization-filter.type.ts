import { RealizationProductFilterType } from './realization-product-filter.type';

export interface RealizationFilterType extends RealizationProductFilterType {
	id?: number;
	period?: [Date, Date];
	onlyWorkDays?: boolean;
	docName?: string;
	clientIds?: number[];
	excludeContractorIds?: number[];
	excludeCompanyIds?: number[];
}
