import { ProductFilterInterface } from '../product/product.interface';

export interface RealizationProductFilterInterface extends ProductFilterInterface {
	departmentIds?: number[];
	authorIds?: number[];
}

export interface RealizationFilterInterface extends RealizationProductFilterInterface {
	id?: number;
	period?: [Date, Date];
	onlyWorkDays?: boolean;
	docName?: string;
	clientIds?: number[];
	excludeContractorIds?: number[];
	excludeCompanyIds?: number[];
}
