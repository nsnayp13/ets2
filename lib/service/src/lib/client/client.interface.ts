import { RealizationFilterInterface } from '../realization/realization.interface';

export interface ClientWithSaleFilterInterface {
	withSale?: RealizationFilterInterface;
	withoutSale?: RealizationFilterInterface;
}

export interface ClientFilterInterface extends ClientWithSaleFilterInterface {
	id?: number;
}

export interface UpdateClientResponsibleInterface {
	clientsNowPlan?: number | null;
	clientsNewPlan?: number | null;
	clientsFDMPlan?: number | null;
	clientsNewWithPotentialPlan?: number | null;
	meetingsPlan?: number | null;
	callsClientsNewPlan?: number | null;
	callsClientsFDMPlan?: number | null;
	realizationClientsNewPlan?: number | null;
	realizationClientsNewSumPlan?: number | null;
	potentialPositivePlan?: number | null;
	potentialNegativePlan?: number | null;
	potentialFDMPlan?: number | null;
	potentialNowPlan?: number | null;
	potentialDiffPlan?: number | null;
	clientsNowUnfilledPlan?: number | null;
	potentialFillPlan?: number | null;
	marginPlan?: number | null;
}

// Re-export the response interface
export * from './client-responsible-report.interface';
