export interface AccountFormData {
	id?: number | null;
	email?: string | null;
	phone?: string | null;
	name?: string | null;
	lastName?: string | null;
	active?: boolean | null;
	apiEnabled?: boolean | null;
	complexEnabled?: boolean | null;
	minOrderSum?: number | null;
}
