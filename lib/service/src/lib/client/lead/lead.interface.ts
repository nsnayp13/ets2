import { LEAD_STATUS } from './entities/lead-status.enum';

export interface CreateLeadInterface {
	utm?: string;
	region?: string;
	phone: number;
	userId: number;
	description?: string;
	status?: LEAD_STATUS | null;
}

export type UpdateLeadInterface = Partial<CreateLeadInterface>;
