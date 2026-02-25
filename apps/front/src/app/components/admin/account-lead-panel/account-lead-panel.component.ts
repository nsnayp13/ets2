import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	effect,
	inject,
	input,
	Input,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Splitter } from 'primeng/splitter';
import { ScrollPanel } from 'primeng/scrollpanel';
import { ButtonModule } from 'primeng/button';
import { Apollo } from 'apollo-angular';
import { AccountLeadFormComponent } from './account-lead-form/account-lead-form.component';
import { CallHistoryByPhoneComponent } from '../client-panel/tabs/call-history-by-phone/call-history-by-phone.component';
import { ClientCreateWizardComponent } from '../client-panel/client-create-wizard/client-create-wizard.component';
import type { ClientCreateWizardData } from '../client-panel/client-create-wizard/client-create-wizard.component';
import { AccountLeadModel, AccountLeadFormChanges } from './account-lead.types';
import {
	GET_ACCOUNT,
	GetAccountResponse,
} from '../client-panel/account-form/account-form.graphql';
import { AccountOutput } from '@common/back-gql/graphql';
import {
	GET_DEPARTMENTS_QUERY,
	DepartmentsResponse,
} from '../../../shared/graphql/departments/departments.query';
import type { DepartmentOption } from './account-lead.types';

/** Маппинг AccountOutput (GraphQL) в AccountLeadModel (форма лида) */
function accountOutputToLeadModel(account: AccountOutput | null | undefined): AccountLeadModel {
	if (!account) {
		return {
			id: null,
			email: null,
			partner_id: null,
			status_customer_id: null,
			comment: null,
		};
	}
	const clientId = account.client?.id != null ? Number(account.client.id) : null;
	return {
		id: account.id ?? null,
		client_id: clientId,
		email: account.email ?? null,
		phone: account.phone != null ? String(account.phone) : null,
		name: account.name ?? null,
		second_name: account.secondName ?? null,
		last_name: account.lastName ?? null,
		partner_id: account.branchId ?? null,
		hide_cheap: account.hideCheap ?? null,
		hide_cheap_value: account.hideCheapValue ?? null,
		min_order_sum: account.minOrderSum ?? null,
		active: account.active ?? null,
		status_customer_id: null,
		comment: null,
		user_id: null,
		dc: account.dateCreate ?? null,
	};
}

@Component({
	selector: 'ets-account-lead-panel',
	standalone: true,
	imports: [
		CommonModule,
		Splitter,
		ScrollPanel,
		ButtonModule,
		AccountLeadFormComponent,
		CallHistoryByPhoneComponent,
		ClientCreateWizardComponent,
	],
	templateUrl: './account-lead-panel.component.html',
	styleUrl: './account-lead-panel.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'wh-full',
	},
})
export class AccountLeadPanelComponent {
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);

	/** Id лида из роута (admin/account-lead/:id). Для загрузки модели по API. */
	readonly leadId = input<number | null>(null);

	/** Пропсы при открытии в окне (popup): задаёт leadId, т.к. роута нет. Сервис попапа передаёт сюда объект. */
	private readonly _componentProps = signal<{ leadId?: number } | undefined>(undefined);
	@Input() set componentProps(v: { leadId?: number } | undefined) {
		this._componentProps.set(v ?? undefined);
	}

	/** Модель лида (аккаунт-сирота). При открытии панели передаётся снаружи или создаётся пустая. */
	readonly model = signal<AccountLeadModel | null>(null);

	readonly loadingSave = signal(false);
	/** Загрузка аккаунта с бэка по id */
	readonly loadingAccount = signal(false);
	/** Ошибка загрузки аккаунта */
	readonly loadError = signal<string | null>(null);

	/** Список подразделений (как в client-panel — запрос departments) */
	readonly departments = signal<DepartmentOption[]>([]);

	/** Номер телефона из формы для истории звонков справа */
	readonly phoneForHistory = computed(() => {
		const m = this.model();
		const phone = m?.phone;
		if (phone == null) return '';
		return String(phone).trim();
	});

	/** Размеры панелей сплиттера: слева форма, справа история */
	readonly panelSizes = [50, 50];

	/** Показать визард создания клиента вместо формы лида */
	readonly showWizard = signal(false);

	/** Начальные данные для визарда (email, phone из лида) */
	readonly wizardInitialData = signal<Partial<ClientCreateWizardData> | null>(null);

	constructor() {
		this.loadDepartments();
		effect(() => {
			const id = this.leadId() ?? this._componentProps()?.leadId ?? null;
			if (id != null) {
				this.loadAccountById(id);
			} else {
				this.model.set(null);
				this.loadError.set(null);
			}
		});
	}

	private loadDepartments(): void {
		this.apollo
			.query<DepartmentsResponse>({
				query: GET_DEPARTMENTS_QUERY,
				fetchPolicy: 'cache-first',
			})
			.subscribe({
				next: result => {
					const list = result.data?.departments ?? [];
					this.departments.set(
						list
							.map(d => ({ id: d.id, title: d.title ?? '' }))
							.sort((a, b) => a.title.localeCompare(b.title, 'ru')),
					);
				},
				error: () => this.departments.set([]),
			});
	}

	private loadAccountById(id: number): void {
		this.loadingAccount.set(true);
		this.loadError.set(null);
		this.apollo
			.query<GetAccountResponse>({
				query: GET_ACCOUNT,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const raw = result.data?.account;
					const account = Array.isArray(raw) ? raw[0] : raw;
					if (account) {
						this.model.set(accountOutputToLeadModel(account));
					} else {
						this.loadError.set('Аккаунт не найден');
						this.model.set(null);
					}
					this.loadingAccount.set(false);
				},
				error: err => {
					this.loadError.set(err?.message ?? 'Ошибка загрузки аккаунта');
					this.model.set(null);
					this.loadingAccount.set(false);
				},
			});
	}

	onSave(_changes: AccountLeadFormChanges): void {
		// Интеграция с API: здесь можно вызвать REST put /client/accountOrphan или GraphQL mutation
		this.loadingSave.set(true);
		// TODO: вызов API, затем model.set(updated)
		setTimeout(() => this.loadingSave.set(false), 500);
	}

	/** Открыть визард создания клиента с email/phone/accountId из лида */
	onCreateClient(payload: {
		email: string | null;
		phone: string | null;
		accountId: number | null;
	}): void {
		this.wizardInitialData.set({
			email: payload.email ?? undefined,
			phone: payload.phone ?? undefined,
			accountId: payload.accountId ?? undefined,
		});
		this.showWizard.set(true);
		this.cdr.markForCheck();
	}

	/** Вернуться из визарда к форме лида */
	onWizardBack(): void {
		this.showWizard.set(false);
		this.wizardInitialData.set(null);
	}

	/** Установить модель снаружи (например, при открытии по id лида) */
	setModel(value: AccountLeadModel | null): void {
		this.model.set(value);
	}
}
