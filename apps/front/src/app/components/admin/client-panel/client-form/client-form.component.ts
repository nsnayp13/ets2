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
import { AccountFormData } from './user-form.interface';
import { setApolloClient, UserFormConfig } from './user-form.config';
import { HASURA_APOLLO_CLIENT } from '../../../../app.config';
import { ApolloClient } from '@apollo/client';
import { ClientFormBackendService } from './service/client-form-backend.service';

// TODO: сделать создание форм через nx генератор с нужными параметрами, например именами сущностей
@Component({
	selector: 'ets-client-form',
	imports: [CommonModule, FormBaseComponent],
	templateUrl: './client-form.component.html',
	styleUrl: './client-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientFormComponent implements OnChanges {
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
			formConfig: UserFormConfig,
			initialData: this.formData,
			submitButtonText: this.formData?.id ? 'Сохранить изменения' : 'Создать пользователя',
			cancelButtonText: 'Отмена',
			resetButtonText: 'Сбросить',
			showResetButton: true,
			apolloClient: this.apolloClient,
			// Конфигурация toast уведомлений
			toastConfig: {
				successMessage: this.formData?.id
					? 'Пользователь успешно обновлен!'
					: 'Пользователь успешно создан!',
				errorMessage: this.formData?.id
					? 'Ошибка при обновлении пользователя'
					: 'Ошибка при создании пользователя',
				showAutoToast: true,
			},
		};
	}

	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<AccountFormData>;

	private readonly apollo = inject(HASURA_APOLLO_CLIENT);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly clientBackendService = inject(ClientFormBackendService);

	get apolloClient(): ApolloClient {
		return this.apollo;
	}

	ngOnChanges(): void {
		if (this.componentProps?.id) {
			this.loadClientDataFromBackend(this.componentProps.id);
		} else if (this.initialData) {
			// Если переданы начальные данные, используем их
			this.formData = this.initialData;
			this.isFormReady = true;
		} else {
			// Если нет данных, создаем пустую форму
			this.formData = {
				name: '',
				lastName: null,
				active: true,
				email: null,
				phone: null,
				apiEnabled: null,
				complexEnabled: null,
				minOrderSum: null,
			};
			this.isFormReady = true;
		}
	}

	constructor() {
		// Инициализируем Apollo Client в конфигурации
		setApolloClient(this.apollo);
	}

	/**
	 * Загружает данные пользователя из Backend через UserResolver (включая userExts)
	 */
	private async loadClientDataFromBackend(id: number): Promise<void> {
		this.isLoading = true;
		this.cdr.detectChanges();

		try {
			// Загружаем данные пользователя через UserResolver (теперь включает userExts и roles)
			const userData = await this.clientBackendService.getAccount(id).toPromise();

			this.formData = {
				...userData,
				name: userData?.name || '',
				email: userData?.email,
				phone: userData?.phone,
				lastName: userData?.lastName,
				active: userData?.active,
				apiEnabled: userData?.apiEnabled,
				complexEnabled: userData?.complexEnabled,
				minOrderSum: userData?.minOrderSum,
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
				this.formBase.showErrorToast(
					'Ошибка при загрузке данных пользователя' + `${_error}`,
				);
			}
		}
	}

	// Обработчики событий
	public onFormSubmit(data: FormSubmitData<AccountFormData>): void {
		// Определяем, создание это или обновление
		// Проверяем this.formData.id т.к. disabled поля могут не попадать в values

		if (this.formData?.id) {
			// Для обновления используем только измененные поля + ID
			// НО для userExts всегда передаем полный массив (желаемое состояние)
			const updateData = {
				...data.valuesChanges,
				id: this.formData.id,
			} as AccountFormData;

			// Обновление существующего пользователя
			this.clientBackendService.updateAccount(updateData).subscribe({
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
			// Для создания используем все данные формы
			const formData = data.values;

			// Создание нового пользователя
			this.clientBackendService.createAccount(formData).subscribe({
				next: createdData => {
					this.formData = createdData;
					this.formSubmit.emit(data);
					// Обрабатываем успешное создание с toast уведомлением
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
		}
	}

	public onFormCancel(): void {
		this.formCancel.emit();
	}

	public onFormReset(): void {
		this.formReset.emit();
	}
}
