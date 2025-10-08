import { IDNumber } from '../base-types';

export type MultiplicitySaleTemplateID = IDNumber;

export type MultiplicitySaleTemplateFields = {
	id: MultiplicitySaleTemplateID;
	name: string;
	description?: string;
};
