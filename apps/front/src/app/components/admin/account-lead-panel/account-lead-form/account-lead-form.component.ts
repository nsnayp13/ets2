import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	EventEmitter,
	inject,
	Input,
	OnChanges,
	OnInit,
	Output,
	SimpleChanges,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ButtonModule } from 'primeng/button';
import {
	AccountLeadModel,
	AccountLeadFormChanges,
	ACCOUNT_LEAD_STATUS_LIST,
	DepartmentOption,
} from '../account-lead.types';
import { ClientLookupComponent } from '../client-lookup/client-lookup.component';
import { PhoneFormatPipe } from '../../../../shared/pipes/phone-format.pipe';

/** Выбор "Это клиент?" */
export type IsClientChoice = true | false | null;

@Component({
	selector: 'ets-account-lead-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		SelectModule,
		SelectButtonModule,
		ButtonModule,
		ClientLookupComponent,
	],
	templateUrl: './account-lead-form.component.html',
	styleUrl: './account-lead-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountLeadFormComponent implements OnInit, OnChanges {
	@Input() model: AccountLeadModel | null = null;
	@Input() loadingSave = false;
	@Input() departments: DepartmentOption[] = [];
	@Input() statusList = ACCOUNT_LEAD_STATUS_LIST;

	@Output() save = new EventEmitter<AccountLeadFormChanges>();

	/** Эмит при нажатии «Создать нового клиента» — родитель открывает визард с initialData */
	@Output() createClient = new EventEmitter<{
		email: string | null;
		phone: string | null;
		accountId: number | null;
	}>();

	form!: FormGroup;

	/** Текущий выбор "Это клиент?" — сигнал, чтобы при OnPush обновлялся шаблон */
	readonly isClientChoice = signal<IsClientChoice>(null);

	private readonly destroyRef = inject(DestroyRef);

	constructor(private readonly fb: FormBuilder) {}

	ngOnInit(): void {
		this.buildForm();
		this.patchForm(this.model);
		this.form
			.get('is_client')!
			.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe((v: IsClientChoice) => this.isClientChoice.set(v ?? null));
		this.isClientChoice.set(this.form.get('is_client')?.value ?? null);
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['model'] && this.form) {
			this.patchForm(this.model);
		}
	}

	/** Опции для SelectButton "Это клиент?" */
	readonly isClientOptions = [
		{ label: 'Да', value: true as const },
		{ label: 'Нет', value: false as const },
	];

	private buildForm(): void {
		this.form = this.fb.group({
			is_client: [null as IsClientChoice],
			client_id: [null as number | null],
			status_customer_id: [null as number | null],
		});
	}

	private patchForm(m: AccountLeadModel | null): void {
		if (!this.form) return;
		const empty = {
			client_id: null as number | null,
			status_customer_id: null as number | null,
			is_client: null as IsClientChoice,
		};
		if (!m) {
			this.form.patchValue(empty, { emitEvent: false });
			this.isClientChoice.set(null);
			return;
		}
		this.form.patchValue(
			{
				client_id: m.client_id ?? null,
				status_customer_id: m.status_customer_id ?? null,
				is_client: null as IsClientChoice,
			},
			{ emitEvent: false },
		);
		this.isClientChoice.set(this.form.get('is_client')?.value ?? null);
	}

	/** Телефон для отображения (обход TS2531 в шаблоне) */
	getDisplayPhone(): string {
		const p = this.model?.phone;
		if (p == null) return '—';
		return new PhoneFormatPipe().transform(String(p));
	}

	/** Название подразделения по model.partner_id для отображения строкой */
	getDepartmentTitle(): string {
		const id = this.model?.partner_id;
		if (id == null) return '—';
		return this.departments.find(d => d.id === id)?.title ?? '—';
	}

	/** Кнопка "Создать нового клиента" — эмит для открытия визарда в панели */
	onCreateClient(): void {
		this.createClient.emit({
			email: this.model?.email ?? null,
			phone: this.model?.phone != null ? String(this.model.phone) : null,
			accountId: this.model?.id ?? null,
		});
	}

	onSubmit(): void {
		if (this.form.invalid || this.form.pending) return;
		const value = { ...this.form.value } as AccountLeadFormChanges;
		value['is_client'] = this.form.get('is_client')?.value ?? null;
		// Display-only data from model (not form controls)
		value['phone'] = this.model?.phone ?? null;
		value['email'] = this.model?.email ?? null;
		value['partner_id'] = this.model?.partner_id ?? null;
		this.save.emit(value);
	}
}
