import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	EventEmitter,
	inject,
	Input,
	OnChanges,
	Output,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBaseComponent,
	FormBaseConfig,
	FormSubmitData,
} from '../../../../shared/components/form-base/form-base.component';
import { AccountFormData } from './account-form.interface';
import { setApolloClient, AccountFormConfig } from './account-form.config';
import { HASURA_APOLLO_CLIENT } from '../../../../app.config';
import { ApolloClient } from '@apollo/client';
import { AccountFormBackendService } from './service/account-form-backend.service';

@Component({
	selector: 'ets-account-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent],
	templateUrl: './account-form.component.html',
	styleUrl: './account-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountFormComponent implements OnChanges {
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() initialData: AccountFormData | null = null;
	@Input() componentProps!: { id?: number };
	@Input() callback?: () => void;
	@Output() formSubmit = new EventEmitter<FormSubmitData<AccountFormData>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	public isLoading = false;
	public formData: AccountFormData | null = null;
	public isFormReady = false;

	// Конфигурация формы - геттер
	public get formConfig(): FormBaseConfig<AccountFormData> {
		return {
			formConfig: AccountFormConfig,
			initialData: this.formData,
			submitButtonText: this.formData?.id ? 'Сохранить изменения' : 'Создать аккаунт',
			cancelButtonText: 'Отмена',
			resetButtonText: 'Сбросить',
			showResetButton: true,
			apolloClient: this.apolloClient,
			// Конфигурация toast уведомлений
			toastConfig: {
				successMessage: this.formData?.id
					? 'Аккаунт успешно обновлен!'
					: 'Аккаунт успешно создан!',
				errorMessage: this.formData?.id
					? 'Ошибка при обновлении аккаунта'
					: 'Ошибка при создании аккаунта',
				showAutoToast: true,
			},
		};
	}

	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<AccountFormData>;

	private readonly apollo = inject(HASURA_APOLLO_CLIENT);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly accountBackendService = inject(AccountFormBackendService);

	get apolloClient(): ApolloClient {
		return this.apollo;
	}

	ngOnChanges(): void {
		if (this.componentProps?.id) {
			this.loadAccountDataFromBackend(this.componentProps.id);
		} else if (this.initialData) {
			// Если переданы начальные данные, используем их
			this.formData = this.initialData;
			this.isFormReady = true;
		} else {
			// Если нет данных, создаем пустую форму
			this.formData = {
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
			};
			this.isFormReady = true;
		}
	}

	constructor() {
		// Инициализируем Apollo Client в конфигурации
		setApolloClient(this.apollo);
	}

	/**
	 * Загружает данные аккаунта из Backend через AccountResolver
	 */
	private async loadAccountDataFromBackend(id: number): Promise<void> {
		this.isLoading = true;
		this.cdr.detectChanges();

		try {
			// Загружаем данные аккаунта через AccountResolver
			const accountData = await this.accountBackendService.getAccount(id).toPromise();

			this.formData = {
				...accountData,
				email: accountData?.email,
				phone: accountData?.phone,
				name: accountData?.name,
				secondName: accountData?.secondName,
				lastName: accountData?.lastName,
				active: accountData?.active,
				apiEnabled: accountData?.apiEnabled,
				complexEnabled: accountData?.complexEnabled,
				hideCheap: accountData?.hideCheap,
				hideCheapValue: accountData?.hideCheapValue,
				maxHitCount: accountData?.maxHitCount,
				minOrderSum: accountData?.minOrderSum,
				branchId: accountData?.branchId,
				contractorDefaultId: accountData?.contractorDefaultId,
			};

			this.isFormReady = true;
			this.isLoading = false;
			this.cdr.detectChanges();
		} catch (_error) {
			this.isFormReady = true;
			this.isLoading = false;
			this.cdr.detectChanges();
			// Показываем toast уведомление об ошибке загрузки
			if (this.formBase) {
				this.formBase.showErrorToast('Ошибка при загрузке данных аккаунта' + `${_error}`);
			}
		}
	}

	// Обработчики событий
	public onFormSubmit(data: FormSubmitData<AccountFormData>): void {
		// Определяем, создание это или обновление
		// Проверяем this.formData.id т.к. disabled поля могут не попадать в values

		if (this.formData?.id) {
			// Для обновления используем только измененные поля + ID
			const updateData = {
				...data.valuesChanges,
				id: this.formData.id,
			} as AccountFormData;

			// Обновление существующего аккаунта
			this.accountBackendService.updateAccount(updateData).subscribe({
				next: updatedData => {
					this.formData = updatedData;

					this.formSubmit.emit(data);
					// Обрабатываем успешное сохранение с toast уведомлением
					this.formBase.handleSubmitSuccess(data);
					// Вызываем callback если он задан
					if (this.callback) {
						this.callback();
					}
				},
				error: error => {
					// Обрабатываем ошибку с toast уведомлением
					this.formBase.handleSubmitError(error, data);
				},
			});
		} else {
			// Создание аккаунта через форму не поддерживается
			// Аккаунты создаются через механизм регистрации (signup)
			this.formBase.showErrorToast(
				'Создание аккаунта через форму не поддерживается. Используйте механизм регистрации.',
			);
		}
	}

	public onFormCancel(): void {
		this.formCancel.emit();
	}

	public onFormReset(): void {
		this.formReset.emit();
	}
}
