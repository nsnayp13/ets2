export interface UserExtData {
	id: number;
	ext: string;
	provider_id: number | null;
}

export interface UserFormData {
	id: number | null;
	name: string;
	last_name: string;
	partner_id: number | null;
	position: string;
	active: boolean;
	user_exts: UserExtData[];
}

export interface UserExtOption {
	value: string;
	label: string;
}

export interface PartnerOption {
	value: string;
	label: string;
}

export interface FieldContext {
	key: string;
}
