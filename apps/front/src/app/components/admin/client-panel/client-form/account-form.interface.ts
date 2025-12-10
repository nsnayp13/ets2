export interface AccountFormData {
	id?: number | null;
	email?: string | null;
	phone?: string | null;
	name?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	active?: boolean | null;
	apiEnabled?: boolean | null;
	complexEnabled?: boolean | null;
	hideCheap?: boolean | null;
	hideCheapValue?: number | null;
	maxHitCount?: number | null;
	minOrderSum?: number | null;
	branchId?: number | null;
	contractorDefaultId?: number | null;
	dateCreate?: Date | null;
}
