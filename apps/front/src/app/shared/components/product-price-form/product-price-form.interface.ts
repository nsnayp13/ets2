export interface ProductPriceFormData {
	id: number | null;
	name: string;
	partner_id: number | null;
	price_code1c: string;
	status: string;
	update_days: number;
	delivery_days: number;
	multiplicity_sale_template_id: number | null;
	currency_value: number | null;
	currency_id: string | null;
	type: string;
	// Добавляем недостающие поля
	coef: number;
	trusted: boolean | null;
	delivery_prob: number | null;
	delivery_prob_id: number | null;
	min_sum: string | null;
	auto_loading_formulas: string[] | null;
	auto_loading_email: string | null;
	auto_loading_enabled: boolean | null;
}

export interface PartnerOption {
	value: string;
	label: string;
}

export interface StatusOption {
	value: string;
	label: string;
}

export interface TypeOption {
	value: string;
	label: string;
}

export interface FieldContext {
	key: string;
}

export interface ItemData {
	id?: number;
	name: string;
	price: number;
	category: string;
}
