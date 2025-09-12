export interface ProductPriceFormData {
	id: number | null;
	name: string;
	partner: {
		id: number;
		title: string;
	};
	price_code1c: string;
	status: string;
	update_days: number;
	delivery_days: number;
	multiplicity_sale_template_id: number | null;
	currency_value: number | null;
	currency_id: number | null;
	type: string;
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
