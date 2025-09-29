import { AccountBaseInterface } from './account-base.interface';

export interface AccountDetailInterface extends AccountBaseInterface {
	active: boolean;
	complexEnabled: boolean;
	minOrderSum: number;
	apiEnabled: boolean;
	clientName: string;
}
