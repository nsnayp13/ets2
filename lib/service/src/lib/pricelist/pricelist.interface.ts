import { CreateType, IDNumber, UpdateType } from '../base-types';
import type { DepartmentFields } from '../department/department.interface';
import type { PriceTypeFields } from '../testEntity/price-type.interface';
import type { MultiplicitySaleTemplateFields } from '../testEntity/multiplicity-sale-template.interface';
import type { ContractorFields } from '../client/contractor/contractor.types';

export type PriceListID = IDNumber;

export type AutoLoadEmailMatchType = 'contains' | 'startsWith' | 'endsWith' | 'regex';

export type AutoLoadEmailRule = {
	type: AutoLoadEmailMatchType;
	value: string;
};

export type AutoLoadEmailSettings = {
	title: AutoLoadEmailRule | null;
	fileName: AutoLoadEmailRule | null;
};

export type PriceListFields = {
	id: PriceListID;
	dateCreate: string;
	status: string;
	currencyId: string;
	currencyValue?: number | null;
	deliveryDays: number;
	coef: number;
	name: string;
	priceCode1c: string;
	updateDays: number;
	trusted: boolean;
	departmentId: number;
	department: DepartmentFields;
	typeId: number;
	type: PriceTypeFields;
	deliveryProb: number;
	deliveryProbId: number;
	minSum: string;
	multiplicitySaleTemplateId: number;
	multiplicitySaleTemplate: MultiplicitySaleTemplateFields;
	autoLoadingFormulas: string[];
	autoLoadingEmail: string;
	autoLoadingEnabled: boolean;
	autoLoadEmailSettings?: AutoLoadEmailSettings | null;
	uploadMapping?: number[] | null;
	onecId: string | null;
	contractorId?: number | null;
	contractor?: ContractorFields;
};

export type PriceListCreateType = CreateType<PriceListFields>;
export type PriceListUpdateType = UpdateType<PriceListFields>;

export type PriceListFilterType = {
	ids?: number[];
	departmentId?: number;
	typeIds?: number[];
	status?: string;
};
