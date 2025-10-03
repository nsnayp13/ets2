import {
	Component,
	EventEmitter,
	Input,
	Output,
	Inject,
	OnInit,
	ViewChild,
	ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBaseComponent,
	FormBaseConfig,
	FormSubmitData,
} from '../form-base/form-base.component';
import { UserFormData } from './user-form.interface';
import { UserFormConfig, setApolloClient } from './user-form.config';
import { UserBackendService } from './services/user-backend.service';
import { ApolloClient } from '@apollo/client';
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { TabsModule } from 'primeng/tabs';
import { GET_USER_EXTS_HASURA, GetUserExtsResponse } from './user-ext.graphql';

@Component({
	selector: 'ets-user-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent, CardModule, DividerModule, TabsModule],
	template: `
		<div *ngIf="isFormReady; else loadingTemplate" class="flexfullwh">
			<ets-form-base
				[autoRenderFields]="true"
				class="flexfullwh flex-col px-4 pb-4"
				[config]="formConfig"
				[isEditMode]="isEditMode"
				[loading]="loading"
				[apolloClient]="apolloClient"
				(formSubmit)="onFormSubmit($event)"
				(formCancel)="onFormCancel()"
				(formReset)="onFormReset()"
			></ets-form-base>
		</div>

		<ng-template #loadingTemplate>
			<div class="flex align-items-center justify-content-center p-4">
				<i class="pi pi-spin pi-spinner mr-2"></i>
				<span>Загрузка данных пользователя...</span>
			</div>
		</ng-template>
	`,
})
export class UserFormComponent implements OnInit {
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() initialData: UserFormData | null = null;
	@Input() componentProps!: { id?: number };

	@Output() formSubmit = new EventEmitter<FormSubmitData<UserFormData>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	public isLoading = false;
	public formData: UserFormData | null = null;
	public isFormReady = false;

	// Конфигурация формы - геттер
	public get formConfig(): FormBaseConfig<UserFormData> {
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

	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<UserFormData>;

	constructor(
		@Inject('HASURA_APOLLO_CLIENT') private readonly apollo: ApolloClient,
		private readonly cdr: ChangeDetectorRef,
		private readonly userBackendService: UserBackendService,
	) {}

	get apolloClient(): ApolloClient {
		return this.apollo;
	}

	ngOnInit(): void {
		// Инициализируем Apollo Client в конфигурации
		setApolloClient(this.apollo);

		// Если есть ID, загружаем данные из Backend
		if (this.componentProps?.id) {
			this.loadUserDataFromBackend(this.componentProps.id);
		} else if (this.initialData) {
			// Если переданы начальные данные, используем их
			this.formData = this.initialData;
			this.isFormReady = true;
		} else {
			// Если нет данных, создаем пустую форму
			this.formData = {
				name: '',
				secondName: null,
				lastName: null,
				active: true,
				departmentId: null,
				partnerId: null,
				email: null,
				phoneWork: null,
				showInListManager: false,
				showInMonitor: false,
				userExts: [],
			};
			this.isFormReady = true;
		}
		this.cdr.detectChanges();
	}

	/**
	 * Загружает данные пользователя из Backend через UserResolver и user_exts из Hasura
	 */
	private async loadUserDataFromBackend(id: number): Promise<void> {
		this.isLoading = true;
		this.cdr.detectChanges();

		try {
			// Загружаем основные данные пользователя через UserResolver
			const userData = await this.userBackendService.getUser(id).toPromise();

			// Загружаем user_exts через Hasura
			const extsResult = await this.apollo.query<GetUserExtsResponse>({
				query: GET_USER_EXTS_HASURA,
				variables: { userId: id },
				fetchPolicy: 'network-only',
			});

			// Объединяем данные
			const userExts = extsResult.data?.mngr_user_ext || [];

			this.formData = {
				...userData,
				name: userData?.name || '',
				userExts: userExts,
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
	public onFormSubmit(data: FormSubmitData<UserFormData>): void {
		// Определяем, создание это или обновление
		// Проверяем this.formData.id т.к. disabled поля могут не попадать в values
		if (this.formData?.id) {
			// Для обновления используем только измененные поля + ID
			// НО для userExts всегда передаем полный массив (желаемое состояние)
			const updateData = {
				...data.valuesChanges,
				id: this.formData.id,
			} as UserFormData;

			// Если userExts изменились или присутствуют, передаем полный массив
			if (data.values.userExts !== undefined) {
				updateData.userExts = data.values.userExts;
			}

			// Обновление существующего пользователя
			this.userBackendService.updateUser(updateData).subscribe({
				next: updatedData => {
					this.formData = updatedData;
					this.formSubmit.emit(data);
					// Обрабатываем успешное сохранение с toast уведомлением
					this.formBase.handleSubmitSuccess(data);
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
			this.userBackendService.createUser(formData).subscribe({
				next: createdData => {
					this.formData = createdData;
					this.formSubmit.emit(data);
					// Обрабатываем успешное создание с toast уведомлением
					this.formBase.handleSubmitSuccess(data);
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
