import { CreateType, IDNumber, UpdateType } from '../base-types';

export type PriceListID = IDNumber;

export type PriceListFields = {
	id: PriceListID;
	dateCreate: string;
	status: string;
	currencyId: string;
	deliveryDays: number;
	coef: number;
	name: string;
	priceCode1c: string;
	updateDays: number;
	trusted: boolean;
	partnerId: number;
	type: number;
	deliveryProb: number;
	deliveryProbId: number;
	minSum: string;
	multiplicitySaleTemplateId: number;
	autoLoadingFormulas: string[];
	autoLoadingEmail: string;
	autoLoadingEnabled: boolean;
	onecId: string | null;
};

export type PriceListCreateType = CreateType<PriceListFields>;
export type PriceListUpdateType = UpdateType<PriceListFields>;
