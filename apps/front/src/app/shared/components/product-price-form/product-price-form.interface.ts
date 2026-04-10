// Интерфейс для формы (с подчеркиваниями для совместимости с API/БД)
export type AutoLoadEmailMatchType = 'contains' | 'startsWith' | 'endsWith' | 'regex';

export interface AutoLoadEmailRule {
	type: AutoLoadEmailMatchType;
	value: string;
}

export interface AutoLoadEmailSettings {
	title: AutoLoadEmailRule | null;
	fileName: AutoLoadEmailRule | null;
}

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
	/** Сырой контрол (InputNumber может отдать number); в API уходит через optionalNullableMinSum → null в БД */
	min_sum: string | number | null;
	auto_loading_formulas: string[] | null;
	auto_loading_email: string | null;
	auto_loading_enabled: boolean | null;
	auto_load_email_settings: AutoLoadEmailSettings | null;
	/** Номер колонки в файле: Артикул (по умолчанию 1) */
	upload_mapping_art?: number;
	/** Номер колонки в файле: Бренд (по умолчанию 2) */
	upload_mapping_brand?: number;
	/** Номер колонки в файле: Наименование (по умолчанию 3) */
	upload_mapping_name?: number;
	/** Номер колонки в файле: Цена (по умолчанию 4) */
	upload_mapping_price?: number;
	/** Номер колонки в файле: Количество (по умолчанию 5) */
	upload_mapping_qty?: number;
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
	value: number; // Изменено с string на number - соответствует типу из бекенда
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
