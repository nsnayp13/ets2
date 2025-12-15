/**
 * Пример регистрации форм в реестре
 *
 * Этот файл демонстрирует, как регистрировать формы для использования
 * с DynamicFormComponent и FormRegistryService
 */

// import { registerFormComponent } from './form-component-map';
// import { AccountFormComponent } from '../../../components/admin/client-panel/account-form/account-form.component';
// import { ClientFormComponent } from '../../../components/admin/client-panel/client-form/client-form.component';
// import { ContactFormComponent } from '../../../components/admin/client-panel/contact-form/contact-form.component';

/**
 * Регистрация всех форм при инициализации приложения
 * Вызовите эту функцию в конструкторе AppComponent или в APP_INITIALIZER
 */
export function registerAllForms(): void {
	// Регистрация формы аккаунта
	//registerFormComponent('account', AccountFormComponent);
	// Регистрация формы клиента
	// registerFormComponent('client', ClientFormComponent);
	// Регистрация формы контакта
	//registerFormComponent('contact', ContactFormComponent);
	// Добавьте другие формы по мере необходимости
	// registerFormComponent('address', AddressFormComponent);
	// registerFormComponent('contractor', ContractorFormComponent);
}

/**
 * Пример использования в компоненте:
 *
 * ```typescript
 * export class ClientPanelComponent {
 *   selectedNodeData = signal<TreeNodeData | null>(null);
 *
 *   formType = computed(() => this.selectedNodeData()?.levelType ?? null);
 *   formProps = computed(() => ({
 *     id: this.selectedNodeData()?.id
 *   }));
 * }
 * ```
 *
 * ```html
 * <ets-dynamic-form
 *   [formType]="formType()"
 *   [formProps]="formProps()"
 * ></ets-dynamic-form>
 * ```
 */
