import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseGqlFormComponent } from '../../../../shared/components/base-gql-form/base-gql-form.component';
import { FormBaseComponent } from '../../../../shared/components/form-base/form-base.component';
import {
	setHasuraApolloClient,
	setBackendApolloClient,
	createDepartmentConstraintField,
	createAccountContractorsConstraintField,
	setCurrentAccountIdForContractors,
} from '../../../../shared/components/form-base/form-hasura.helper';
import { HASURA_APOLLO_CLIENT } from '../../../../app.config';
import { AccountOutput, AccountPatchInput } from '@common/back-gql/graphql';
import { ApolloClient } from '@apollo/client';
import { Apollo } from 'apollo-angular';
import { GqlFormConfig } from '../../../../shared/components/base-gql-form/base-gql-form.config';
import {
	createBooleanField,
	createFormConfig,
	createNumberField,
	createStringField,
} from '../../../../shared/components/form-base/form-config.helper';
import { TypedFormConfig } from '../../../../shared/components/form-base/form-builder.interface';
import {
	GET_ACCOUNT,
	CREATE_ACCOUNT,
	UPDATE_ACCOUNT,
	GetAccountResponse,
	CreateAccountResponse,
	UpdateAccountResponse,
} from './account-form.graphql';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { Card } from 'primeng/card';

// Интерфейс данных формы аккаунта
export interface AccountFormData {
	id?: number | null;
	/** Передаётся из дерева при создании аккаунта для клиента */
	clientId?: number | null;
	email?: string | null;
	phone?: string | null;
	name?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	active?: boolean | null;
	apiEnabled?: boolean | null;
	complexEnabled?: boolean | null;
	hideCheap?: boolean | null;
	hideCheapValue?: number | null;
	maxHitCount?: number | null;
	minOrderSum?: number | null;
	branchId?: number | null;
	contractorDefaultId?: number | null;
	dateCreate?: string | null;
}

// Конфигурация полей формы
const AccountFormFieldsConfig: TypedFormConfig<AccountFormData> = createFormConfig({
	id: createNumberField('ID', {
		hidden: true,
	}),
	clientId: createNumberField('Client ID', {
		hidden: true,
	}),
	email: createStringField('Email', {
		placeholder: 'Введите Email аккаунта',
		required: true,
		minLength: 2,
		maxLength: 150,
		pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
	}),
	phone: createStringField('Телефон при регистрации', {
		placeholder: 'Введите телефон',
		required: false,
		maxLength: 20,
	}),
	name: createStringField('Имя', {
		placeholder: 'Введите имя',
		required: false,
		maxLength: 150,
	}),
	secondName: createStringField('Отчество', {
		placeholder: 'Введите отчество',
		required: false,
		maxLength: 150,
	}),
	lastName: createStringField('Фамилия', {
		placeholder: 'Введите фамилию',
		required: false,
		maxLength: 150,
	}),
	active: createBooleanField('Доступ на сайт', {
		placeholder: 'Аккаунт активен',
		required: false,
	}),
	apiEnabled: createBooleanField('Доступ к API', {
		placeholder: 'Доступ к API включен',
		required: false,
	}),
	complexEnabled: createBooleanField('Доступ к комплексным заменам', {
		placeholder: 'Доступ к комплексным заменам включен',
		required: false,
	}),
	hideCheap: createBooleanField('Скрывать дешевые товары', {
		placeholder: 'Скрывать дешевые товары',
		required: false,
	}),
	hideCheapValue: createNumberField('Порог скрытия дешевых товаров', {
		placeholder: 'Введите сумму',
		required: false,
	}),
	maxHitCount: createNumberField('Максимальное количество запросов', {
		placeholder: 'Введите количество',
		required: false,
	}),
	minOrderSum: createNumberField('Минимальная сумма заказа', {
		placeholder: 'Введите сумму',
		required: false,
	}),
	branchId: createDepartmentConstraintField('Подразделение', {
		placeholder: 'Выберите подразделение',
		required: false,
	}),
	contractorDefaultId: createAccountContractorsConstraintField(
		'Контрагент для заказов по умолчанию',
		{
			placeholder: 'Выберите контрагента',
			required: false,
		},
	),
	dateCreate: createStringField('Дата создания', {
		placeholder: 'Дата создания аккаунта',
		required: false,
		readonly: true,
	}),
});

// Полная конфигурация формы с GQL запросами и мапперами
const AccountFormFullConfig: GqlFormConfig<
	AccountFormData,
	AccountOutput,
	{ clientId: number; email?: string | null; phone?: string | null; name?: string | null; secondName?: string | null; lastName?: string | null; active?: boolean | null; apiEnabled?: boolean | null; complexEnabled?: boolean | null; hideCheap?: boolean | null; hideCheapValue?: number | null; maxHitCount?: number | null; minOrderSum?: number | null; branchId?: number | null; contractorDefaultId?: number | null },
	AccountPatchInput
> = {
	formConfig: AccountFormFieldsConfig,
	gql: {
		get: GET_ACCOUNT,
		create: CREATE_ACCOUNT,
		update: UPDATE_ACCOUNT,
	},
	mapper: {
		backendToForm: (backend: AccountOutput): AccountFormData => {
			setCurrentAccountIdForContractors(backend.id ?? undefined);
			return {
			id: backend.id,
			email: backend.email ?? null,
			phone: backend.phone ? String(backend.phone) : null,
			name: backend.name ?? null,
			secondName: backend.secondName ?? null,
			lastName: backend.lastName ?? null,
			active: backend.active ?? null,
			apiEnabled: backend.apiEnabled ?? null,
			complexEnabled: backend.complexEnabled ?? null,
			hideCheap: backend.hideCheap ?? null,
			hideCheapValue: backend.hideCheapValue ?? null,
			maxHitCount: backend.maxHitCount ?? null,
			minOrderSum: backend.minOrderSum ?? null,
			branchId: backend.branchId ?? null,
			contractorDefaultId: backend.contractorDefaultId ?? null,
			dateCreate: backend.dateCreate
				? typeof backend.dateCreate === 'string'
					? backend.dateCreate
					: backend.dateCreate instanceof Date
						? backend.dateCreate.toLocaleString('ru-RU')
						: String(backend.dateCreate)
				: null,
		};
		},
		formToCreateInput: (form: AccountFormData) => {
			if (form.clientId == null) {
				throw new Error('clientId обязателен для создания аккаунта');
			}
			return {
				clientId: form.clientId,
				email: form.email ?? undefined,
				phone: form.phone ?? undefined,
				name: form.name ?? undefined,
				secondName: form.secondName ?? undefined,
				lastName: form.lastName ?? undefined,
				active: form.active ?? undefined,
				apiEnabled: form.apiEnabled ?? undefined,
				complexEnabled: form.complexEnabled ?? undefined,
				hideCheap: form.hideCheap ?? undefined,
				hideCheapValue: form.hideCheapValue ?? undefined,
				maxHitCount: form.maxHitCount ?? undefined,
				minOrderSum: form.minOrderSum ?? undefined,
				branchId: form.branchId ?? undefined,
				contractorDefaultId: form.contractorDefaultId ?? undefined,
			};
		},
		formToUpdateInput: (form: AccountFormData): AccountPatchInput => {
			if (!form.id) {
				throw new Error('ID аккаунта обязателен для обновления');
			}
			return {
				id: form.id,
				email: form.email ?? undefined,
				phone: form.phone ?? undefined,
				name: form.name ?? undefined,
				secondName: form.secondName ?? undefined,
				lastName: form.lastName ?? undefined,
				active: form.active ?? undefined,
				apiEnabled: form.apiEnabled ?? undefined,
				complexEnabled: form.complexEnabled ?? undefined,
				hideCheap: form.hideCheap ?? undefined,
				hideCheapValue: form.hideCheapValue ?? undefined,
				maxHitCount: form.maxHitCount ?? undefined,
				minOrderSum: form.minOrderSum ?? undefined,
				branchId: form.branchId ?? undefined,
				contractorDefaultId: form.contractorDefaultId ?? undefined,
			};
		},
		extractGetResponse: (response: GetAccountResponse): AccountOutput => response.account,
		extractCreateResponse: (response: CreateAccountResponse): AccountOutput =>
			response.createAccount,
		extractUpdateResponse: (response: UpdateAccountResponse): AccountOutput =>
			response.patchAccount,
	},
	meta: {
		entityName: 'аккаунт',
		loadingMessage: 'Загрузка данных аккаунта...',
		canCreate: true,
		emptyFormData: (): AccountFormData => ({
			clientId: null,
			email: null,
			phone: null,
			name: null,
			secondName: null,
			lastName: null,
			active: true,
			apiEnabled: null,
			complexEnabled: null,
			hideCheap: null,
			hideCheapValue: null,
			maxHitCount: null,
			minOrderSum: null,
			branchId: null,
			contractorDefaultId: null,
			dateCreate: null,
		}),
	},
};

@Component({
	selector: 'ets-account-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent, Card],
	templateUrl: './account-form.component.html',
	styleUrl: './account-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountFormComponent
	extends BaseGqlFormComponent<
		AccountFormData,
		AccountOutput,
		{ clientId: number; email?: string | null; phone?: string | null; name?: string | null; secondName?: string | null; lastName?: string | null; active?: boolean | null; apiEnabled?: boolean | null; complexEnabled?: boolean | null; hideCheap?: boolean | null; hideCheapValue?: number | null; maxHitCount?: number | null; minOrderSum?: number | null; branchId?: number | null; contractorDefaultId?: number | null },
		AccountPatchInput
	>
	implements TabbedComponent
{
	private readonly hasuraApollo = inject(HASURA_APOLLO_CLIENT);
	private readonly backendApollo = inject(Apollo);

	constructor() {
		super();
		setHasuraApolloClient(this.hasuraApollo);
		setBackendApolloClient(this.backendApollo);
	}

	override ngOnInit(): void {
		super.ngOnInit();
		// При открытии формы создания аккаунта (clientId из дерева, id нет) подставляем clientId в форму
		const props = this.componentProps as { id?: number; clientId?: number } | undefined;
		if (props?.clientId != null && props?.id == null) {
			this.formData.update(d => (d ? { ...d, clientId: props.clientId! } : d));
		}
	}

	override get apolloClient(): ApolloClient {
		return this.hasuraApollo;
	}

	protected getConfig() {
		return AccountFormFullConfig;
	}

	/**
	 * Output для передачи контента таба "Уровень цен" родительскому компоненту
	 */
	priceLevelContent = output<{ accountId?: number }>();

	/**
	 * Возвращает конфигурацию табов для компонента аккаунта
	 */
	getTabsConfig(): TabConfig[] {
		return [
			{ value: '0', label: 'Информация' },
			{ value: '1', label: 'Уровень цен' },
		];
	}

	/**
	 * Метод для инициализации контента таба "Уровень цен"
	 * Вызывается родительским компонентом при активации таба
	 */
	initPriceLevelTab(): void {
		const accountId = this.formData()?.id;
		if (accountId) {
			this.priceLevelContent.emit({ accountId });
		}
	}
}
