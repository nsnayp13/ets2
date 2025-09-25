import { ClientWithSaleFilterInterface } from './client.interface';

export interface ContractorFilterInterface extends ClientWithSaleFilterInterface {
	id?: number;
	inn?: string;
}
