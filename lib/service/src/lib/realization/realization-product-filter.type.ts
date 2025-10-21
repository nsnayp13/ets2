import { ProductFilterInterface } from '../product/product.interface';

export interface RealizationProductFilterType extends ProductFilterInterface {
	departmentIds?: number[];
	authorIds?: number[];
	sectionIds?: number[];
}
