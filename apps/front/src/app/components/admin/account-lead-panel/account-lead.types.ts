/** Модель лида (аккаунт-сирота), аналог IAccountOrphanM из etsgroup9 */
export interface AccountLeadModel {
	id: number | null;
	/** Id клиента (company + department + responsible) для привязки лида */
	client_id?: number | null;
	active?: boolean | null;
	discount_type?: number | null;
	email: string | null;
	hide_cheap?: boolean | null;
	hide_cheap_value?: number | null;
	last_name?: string | null;
	max_catalog_hit?: number | null;
	max_query_count?: number | null;
	min_order_limit?: boolean | null;
	name?: string | null;
	partner_id: number | null;
	second_name?: string | null;
	default_requisite_id?: number | null;
	status_customer_id: number | null;
	user_id?: number | string | null;
	phone?: number | string | null;
	dc?: string | Date | null;
	min_order_sum?: number | null;
	discount_type_id?: number | null;
	contractor?: unknown;
	comment?: string | null;
}

export interface AccountLeadFormChanges {
	[key: string]: unknown;
}

export const ACCOUNT_LEAD_STATUS_LIST = [
	{ id: 3, title: 'Брак' },
	{ id: 2, title: 'Успех' },
	{ id: 4, title: 'Перенос' },
];

export const MIN_ORDER_SUMS = [
	{ id: 1, value: '500' },
	{ id: 2, value: '1000' },
	{ id: 3, value: '3000' },
	{ id: 4, value: '5000' },
	{ id: 5, value: '10000' },
];

export interface DepartmentOption {
	id: number;
	title: string;
}

export interface ManagerOption {
	id: number;
	shortName?: string | null;
	fullName?: string | null;
	lastName?: string;
	name?: string;
}
