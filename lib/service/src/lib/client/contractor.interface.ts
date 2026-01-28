import { ClientWithSaleFilterInterface } from './client.interface';
import { ContractorEntity } from '../entity/contractor.entity';
import { DadataContractorData } from '../dadata/dadata.service';

export interface ContractorFilterInterface extends ClientWithSaleFilterInterface {
	id?: number;
	inn?: string;
}

export interface ContractorSearchType {
	searchQuery?: string;
	dadata?: boolean;
	limit?: number;
}

export interface ContractorSearchResult {
	dbContractors: ContractorEntity[];
	dadataContractors: DadataContractorData[];
}
