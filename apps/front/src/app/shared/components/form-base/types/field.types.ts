import { AbstractControl, FormControl } from '@angular/forms';
import { TemplateRef } from '@angular/core';
import { FormFieldConfig } from '../form-builder.interface';

// Строгие типы для значений полей
export type FieldValue = string | number | boolean | null | unknown[] | Record<string, unknown>;

// Строгие типы для опций constraint полей
export interface ConstraintOption<T extends string | number = string | number> {
	value: T;
	label: string;
}

// Состояние поля с типизацией
export interface FieldState<TValue extends FieldValue = FieldValue> {
	config: FormFieldConfig;
	options: ConstraintOption[];
	isLoading: boolean;
	value: TValue;
	errors: Record<string, unknown> | null;
	touched: boolean;
	dirty: boolean;
	loadingText: string;
	emptyText: string;
}

// Computed данные для поля
export interface FieldComputedData<TValue extends FieldValue = FieldValue> {
	config: FormFieldConfig;
	options: ConstraintOption[];
	isLoading: boolean;
	loadingText: string;
	emptyText: string;
	isConstraint: boolean;
	isNumber: boolean;
	inputType: 'text' | 'email' | 'number';
	isDynamic: boolean;
	isSearch: boolean;
	hasError: boolean;
	errorMessage: string;
	displayValue: string;
	placeholderText: string;
	control: AbstractControl | null;
	typedValue: TValue;
	// Поддержка масок
	hasMask: boolean;
	mask?: string;
	slotChar?: string;
	unmask?: boolean;
}

// События полей
export interface FieldChangeEvent<TValue extends FieldValue = FieldValue> {
	fieldName: string;
	value: TValue;
	previousValue: TValue;
	config: FormFieldConfig;
}

export interface SearchEvent {
	fieldName: string;
	searchTerm: string;
}

export interface FilterEvent {
	fieldName: string;
	filter: string;
}

// Типы для массивов
export interface ArrayFieldEvent<T extends Record<string, unknown> = Record<string, unknown>> {
	fieldName: string;
	index: number;
	action: 'add' | 'remove' | 'update';
	data?: T;
}

export interface StringArrayFieldEvent {
	fieldName: string;
	index: number;
	action: 'add' | 'remove' | 'update';
	value?: string;
}

// Типы для шаблонов
export interface TemplateInitEvent {
	fieldName: string;
	index?: number;
	template: TemplateRef<unknown>;
}

// Утилитарные типы для работы с FormControl
export type FormControlsOf<T = Record<string, unknown>> = {
	[K in keyof T]: FormControl<T[K] extends FieldValue ? T[K] : FieldValue>;
};

export type FieldStateMap<T = Record<string, unknown>> = {
	[K in keyof T]: FieldState<T[K] extends FieldValue ? T[K] : FieldValue>;
};

export type FieldComputedDataMap<T = Record<string, unknown>> = {
	[K in keyof T]: FieldComputedData<T[K] extends FieldValue ? T[K] : FieldValue>;
};
