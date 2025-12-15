import { Injectable, Type } from '@angular/core';
import { BaseGqlFormSignalsComponent } from '../base-gql-form/base-gql-form-signals.component';
import { GqlFormConfig } from '../base-gql-form/base-gql-form.config';

/**
 * Тип узла дерева для связи с формой
 */
export type FormType = string;

/**
 * Базовый тип для данных формы
 */
type BaseFormData = { id?: number | null };

/**
 * Тип конструктора компонента формы
 * Используем базовый тип для более гибкой работы с компонентами, которые наследуются от BaseGqlFormSignalsComponent
 */
export type FormComponentConstructor = Type<
	BaseGqlFormSignalsComponent<BaseFormData, unknown, unknown, unknown>
>;

/**
 * Конфигурация формы в реестре
 */
export interface FormRegistryConfig {
	component: FormComponentConstructor;
	config: () => GqlFormConfig<BaseFormData, unknown, unknown, unknown>;
}

/**
 * Сервис реестра форм
 * Централизованное хранилище всех доступных форм
 */
@Injectable({ providedIn: 'root' })
export class FormRegistryService {
	private registry = new Map<FormType, FormRegistryConfig>();

	/**
	 * Регистрирует форму в реестре
	 */
	register(type: FormType, config: FormRegistryConfig): void {
		this.registry.set(type, config);
	}

	/**
	 * Получает конфигурацию формы по типу
	 */
	getConfig(type: FormType): FormRegistryConfig | null {
		return this.registry.get(type) ?? null;
	}

	/**
	 * Получает компонент формы по типу
	 */
	getComponent(type: FormType): FormComponentConstructor | null {
		const config = this.getConfig(type);
		return config?.component ?? null;
	}

	/**
	 * Проверяет, зарегистрирована ли форма
	 */
	has(type: FormType): boolean {
		return this.registry.has(type);
	}

	/**
	 * Получает все зарегистрированные типы форм
	 */
	getAllTypes(): FormType[] {
		return Array.from(this.registry.keys());
	}

	/**
	 * Удаляет форму из реестра
	 */
	unregister(type: FormType): boolean {
		return this.registry.delete(type);
	}

	/**
	 * Очищает весь реестр
	 */
	clear(): void {
		this.registry.clear();
	}
}
