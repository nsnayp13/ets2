// Интерфейс для формы (с подчеркиваниями, как в Hasura)
export interface ProductPriceFormData {
	id?: number;
	name: string;
	department_id: number | null;
	price_code1c: string;
	status: string;
	update_days: number;
	delivery_days: number;
	multiplicity_sale_template_id: number | null;
	currency_value: number | null;
	currency_id: string | null;
	type_id: number; // Изменено с string на number - соответствует типу из бекенда
	// Добавляем недостающие поля
	coef: number;
	trusted: boolean | null;
	delivery_prob: number | null;
	delivery_prob_id: number | null;
	min_sum: string | null;
	auto_loading_formulas: string[] | null;
	auto_loading_email: string | null;
	auto_loading_enabled: boolean | null;
	onecId: string | null;
	contractor_id: number | null;
}

// Backend типы теперь импортируются из common/back-gql/graphql
// PriceListOutput, CreatePricelistDto, UpdatePricelistDto

export interface PartnerOption {
	value: string;
	label: string;
}

export interface StatusOption {
	value: string;
	label: string;
}

export interface TypeOption {
	value: number; // Изменено с string на number - соответствует типу из Hasura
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
