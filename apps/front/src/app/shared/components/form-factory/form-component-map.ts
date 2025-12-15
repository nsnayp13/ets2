import { Type } from '@angular/core';
import { BaseGqlFormSignalsComponent } from '../base-gql-form/base-gql-form-signals.component';
import { BaseGqlFormComponent } from '../base-gql-form/base-gql-form.component';

/**
 * Тип узла дерева
 */
export type TreeNodeType =
	| 'account'
	| 'client'
	| 'contact'
	| 'address'
	| 'contractor'
	| 'company'
	| 'level'
	| string;

/**
 * Базовый тип для данных формы
 */
type BaseFormData = { id?: number | null };

/**
 * Базовый тип для backend ответа - может быть любым типом
 */
type BaseBackendResponse = unknown;

/**
 * Базовый тип для input данных - может быть never или конкретным типом
 */
type BaseInput = unknown;

/**
 * Тип конструктора компонента формы
 * Принимает любой компонент, который наследуется от BaseGqlFormSignalsComponent или BaseGqlFormComponent
 *
 * Используем конструкторную сигнатуру, которая проверяет только наследование от базового класса.
 * Для обхода строгой проверки типов методов используем type assertion в функции registerFormComponent.
 */
export type FormComponentConstructor = Type<
	| BaseGqlFormSignalsComponent<BaseFormData, BaseBackendResponse, BaseInput, BaseInput>
	| BaseGqlFormComponent<BaseFormData, BaseBackendResponse, BaseInput, BaseInput>
>;

/**
 * Карта связи типов узлов дерева с компонентами форм
 * Используется для динамического рендеринга форм
 */
export const FORM_COMPONENT_MAP = new Map<TreeNodeType, FormComponentConstructor>();

/**
 * Регистрирует компонент формы для типа узла
 * @param type - тип узла дерева
 * @param component - компонент формы, который должен наследоваться от BaseGqlFormSignalsComponent или BaseGqlFormComponent
 *
 * Используем generic тип с constraint для параметра component, чтобы принимать компоненты с любыми generic параметрами.
 * Type assertion используется для обхода строгой проверки типов методов TypeScript, что позволяет принимать
 * компоненты с конкретными типами (AccountOutput, ClientOutput и т.д.) без использования any.
 *
 * Constraint проверяет только наследование от базового класса, но не требует точного соответствия типов методов.
 */
export function registerFormComponent<
	T extends
		| BaseGqlFormSignalsComponent<BaseFormData, unknown, unknown, unknown>
		| BaseGqlFormComponent<BaseFormData, unknown, unknown, unknown>,
>(type: TreeNodeType, component: Type<T>): void {
	FORM_COMPONENT_MAP.set(type, component as unknown as FormComponentConstructor);
}

/**
 * Получает компонент формы по типу узла
 */
export function getFormComponent(type: TreeNodeType): FormComponentConstructor | null {
	return FORM_COMPONENT_MAP.get(type) ?? null;
}
