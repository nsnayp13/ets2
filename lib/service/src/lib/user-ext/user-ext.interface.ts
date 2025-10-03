import { IDNumber } from '../base-types';
import type { CallProviderFields } from '../call-provider/call-provider.interface';

export type UserExtID = IDNumber;

// Плоская структура - только ID-ссылки
export type UserExtFieldsType = {
	id: UserExtID;
	providerId: number;
	ext: string;
	provider?: CallProviderFields;
};
