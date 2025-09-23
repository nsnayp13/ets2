export interface FormState<T = Record<string, unknown>> {
	values: T;
	errors: FormErrors;
	touched: FormTouchedFields;
	dirty: FormDirtyFields;
	valid: boolean;
	pending: boolean;
	initialValues: T;
	changedFields: Set<string>;
}

export interface FormErrors {
	[fieldName: string]: string | null;
}

export interface FormTouchedFields {
	[fieldName: string]: boolean;
}

export interface FormDirtyFields {
	[fieldName: string]: boolean;
}

export interface FormSubmitEvent<T = Record<string, unknown>> {
	values: T;
	valuesChanges: Partial<T>;
}

export interface FormResetEvent {
	timestamp: number;
}

export interface FormCancelEvent {
	hasChanges: boolean;
}
