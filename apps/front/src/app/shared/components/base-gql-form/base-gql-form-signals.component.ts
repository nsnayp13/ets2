import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	inject,
	Input,
	OnInit,
	Output,
	ViewChild,
	computed,
	signal,
	effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import {
	FormBaseComponent,
	FormBaseConfig,
	FormSubmitData,
} from '../form-base/form-base.component';
import { ApolloClient } from '@apollo/client';
import { GqlFormConfig } from './base-gql-form.config';

/**
 * Базовый компонент для форм с GraphQL API (версия с сигналами)
 * Обрабатывает загрузку, создание и обновление сущностей через GQL
 * Использует сигналы для реактивности вместо ChangeDetectorRef
 */
@Component({
	selector: 'ets-base-gql-form-signals',
	standalone: true,
	imports: [CommonModule, FormBaseComponent],
	template: `
		<div *ngIf="isFormReady(); else loadingTemplate" class="wh-full">
			<ets-form-base
				[autoRenderFields]="true"
				class="wh-full flex-col px-4 pb-4"
				[config]="formConfig()"
				[isEditMode]="_isEditMode()"
				[loading]="isLoading()"
				[apolloClient]="apolloClient"
				(formSubmit)="onFormSubmit($event)"
				(formCancel)="onFormCancel()"
				(formReset)="onFormReset()"
			></ets-form-base>
		</div>

		<ng-template #loadingTemplate>
			<div class="flex align-items-center justify-content-center p-4">
				<i class="pi pi-spin pi-spinner mr-2"></i>
				<span>{{ loadingMessage() }}</span>
			</div>
		</ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export abstract class BaseGqlFormSignalsComponent<
	TFormData extends { id?: number | null },
	TBackendResponse,
	TCreateInput = never,
	TUpdateInput = never,
> implements OnInit
{
	protected _isEditMode = signal(false);
	@Input()
	set isEditMode(value: boolean) {
		this._isEditMode.set(value);
	}
	get isEditMode() {
		return this._isEditMode();
	}

	private _loading = signal(false);
	@Input()
	set loading(value: boolean) {
		this._loading.set(value);
	}
	get loading() {
		return this._loading();
	}

	@Input() initialData: TFormData | null = null;

	private _componentProps = signal<{ id?: number } | undefined>(undefined);
	@Input()
	set componentProps(value: { id?: number } | undefined) {
		this._componentProps.set(value);
	}
	get componentProps(): { id?: number } {
		return this._componentProps() ?? {};
	}

	@Input() callback?: () => void;

	private _initialized = signal(false);
	private _lastLoadedId: number | undefined;
	private _isLoading = false;

	@Output() formSubmit = new EventEmitter<FormSubmitData<TFormData>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	// Сигналы состояния формы
	public isLoading = signal(false);
	public formData = signal<TFormData | null>(null);
	public isFormReady = signal(false);
	public loadingMessage = signal('Загрузка данных...');

	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<TFormData>;

	protected readonly apollo = inject(Apollo);

	// Абстрактный метод - должен быть реализован в дочернем классе
	protected abstract getConfig(): GqlFormConfig<
		TFormData,
		TBackendResponse,
		TCreateInput,
		TUpdateInput
	>;

	// Вычисляемый сигнал конфигурации формы
	public formConfig = computed<FormBaseConfig<TFormData>>(() => {
		const config = this.getConfig();
		const data = this.formData();
		const entityName = config.meta.entityName;
		const isEdit = !!data?.id;

		return {
			formConfig: config.formConfig,
			initialData: data,
			submitButtonText: isEdit ? 'Сохранить' : 'Добавить',
			cancelButtonText: 'Отмена',
			resetButtonText: 'Сбросить',
			showResetButton: true,
			apolloClient: this.apolloClient,
			toastConfig: {
				successMessage: isEdit
					? `${entityName} успешно обновлен!`
					: `${entityName} успешно создан!`,
				errorMessage: isEdit
					? `Ошибка при обновлении ${entityName}`
					: `Ошибка при создании ${entityName}`,
				showAutoToast: config.meta.showAutoToast ?? true,
			},
		};
	});

	// Геттер для ApolloClient, используемого в FormBaseComponent
	get apolloClient(): ApolloClient {
		return this.apollo.client;
	}

	constructor() {
		// Реакция на изменение componentProps.id
		effect(() => {
			const props = this._componentProps();
			const initialized = this._initialized();

			// Если componentProps undefined, не загружаем данные
			if (!props) {
				return;
			}

			const newId = props.id;

			// Загружаем данные только после инициализации и только если ID изменился
			if (initialized && newId && newId !== this._lastLoadedId && !this._isLoading) {
				this._lastLoadedId = newId;
				this.isFormReady.set(false);
				this.formData.set(null);
				this.isLoading.set(false);
				this.loadDataFromBackend(newId);
			}
		});
	}

	ngOnInit(): void {
		const config = this.getConfig();
		this.loadingMessage.set(config.meta.loadingMessage);

		// Устанавливаем флаг инициализации в конце, чтобы effect не сработал раньше времени
		if (this.componentProps?.id) {
			this._lastLoadedId = this.componentProps.id;
			this.loadDataFromBackend(this.componentProps.id);
		} else if (this.initialData) {
			this.formData.set(this.initialData);
			this.isFormReady.set(true);
		} else {
			this.formData.set(config.meta.emptyFormData());
			this.isFormReady.set(true);
		}

		// Устанавливаем флаг инициализации после обработки начальных данных
		this._initialized.set(true);
	}

	private async loadDataFromBackend(id: number): Promise<void> {
		// Предотвращаем параллельные запросы
		if (this._isLoading) {
			return;
		}

		const config = this.getConfig();

		if (!config.gql.get) {
			throw new Error(`GQL query 'get' не определен в конфиге`);
		}

		this._isLoading = true;
		this.isLoading.set(true);

		try {
			const result = await this.apollo
				.query({
					query: config.gql.get,
					variables: { id },
					fetchPolicy: 'network-only',
					errorPolicy: 'all',
				})
				.toPromise();

			if (!result?.data) {
				throw new Error('Пустой ответ от сервера');
			}

			const backendData = config.mapper.extractGetResponse(result.data);
			const formData = config.mapper.backendToForm(backendData);

			this.formData.set(formData);

			if (config.hooks?.onAfterLoad) {
				config.hooks.onAfterLoad(formData);
			}

			this.isFormReady.set(true);
			this.isLoading.set(false);
			this._isLoading = false;
		} catch (error) {
			this.isFormReady.set(true);
			this.isLoading.set(false);
			this._isLoading = false;

			if (this.formBase) {
				const errorMessage = error instanceof Error ? error.message : String(error);
				this.formBase.showErrorToast(
					`Ошибка при загрузке данных ${config.meta.entityName}: ${errorMessage}`,
				);
			}
		}
	}

	public onFormSubmit(data: FormSubmitData<TFormData>): void {
		const config = this.getConfig();

		// Хук перед submit
		if (config.hooks?.onBeforeSubmit) {
			const transformed = config.hooks.onBeforeSubmit(data);
			if (transformed === null) {
				return; // Отменяем submit
			}
			// Обновляем данные формы с трансформированными данными
			data = { ...data, values: transformed };
		}

		const currentData = this.formData();
		if (currentData?.id) {
			if (config.meta.canUpdate === false) {
				this.formBase.showErrorToast(
					`Редактирование ${config.meta.entityName} через форму не поддерживается.`,
				);
				return;
			}
			// Обновление
			this.updateEntity(data, config);
		} else {
			// Создание
			if (!config.meta.canCreate) {
				this.formBase.showErrorToast(
					`Создание ${config.meta.entityName} через форму не поддерживается.`,
				);
				return;
			}

			if (!config.gql.create) {
				throw new Error(`GQL mutation 'create' не определена в конфиге`);
			}

			if (!config.mapper.formToCreateInput) {
				throw new Error(`formToCreateInput не определен в конфиге`);
			}

			this.createEntity(data, config);
		}
	}

	private createEntity(
		data: FormSubmitData<TFormData>,
		config: GqlFormConfig<TFormData, TBackendResponse, TCreateInput, TUpdateInput>,
	): void {
		if (!config.mapper.formToCreateInput) {
			throw new Error('formToCreateInput не определен');
		}
		if (!config.gql.create) {
			throw new Error('GQL mutation create не определена');
		}
		if (!config.mapper.extractCreateResponse) {
			throw new Error('extractCreateResponse не определен');
		}

		const formToCreateInput = config.mapper.formToCreateInput;
		const createMutation = config.gql.create;
		const extractCreateResponse = config.mapper.extractCreateResponse;

		const input = formToCreateInput(data.values);

		this.apollo
			.mutate({
				mutation: createMutation,
				variables: { input },
				fetchPolicy: 'no-cache',
			})
			.pipe(
				map(result => {
					if (!result?.data) {
						throw new Error('Пустой ответ от сервера при создании');
					}

					const backendData = extractCreateResponse(result.data);
					return config.mapper.backendToForm(backendData);
				}),
			)
			.subscribe({
				next: createdData => {
					this.formData.set(createdData);
					this.formSubmit.emit(data);
					this.formBase.handleSubmitSuccess(data);

					if (config.hooks?.onAfterCreate) {
						config.hooks.onAfterCreate(createdData);
					}

					if (this.callback) {
						this.callback();
					}
				},
				error: error => {
					this.formBase.handleSubmitError(error, data);
				},
			});
	}

	private updateEntity(
		data: FormSubmitData<TFormData>,
		config: GqlFormConfig<TFormData, TBackendResponse, TCreateInput, TUpdateInput>,
	): void {
		const currentData = this.formData();
		if (!currentData?.id) {
			throw new Error('ID формы не определен для обновления');
		}
		if (!config.gql.update) {
			throw new Error('GQL mutation update не определена');
		}

		if (!config.mapper.formToUpdateInput) {
			throw new Error('formToUpdateInput не определен');
		}

		const updateData = {
			...data.valuesChanges,
			id: currentData.id,
		} as TFormData;

		const input = config.mapper.formToUpdateInput(updateData);

		this.apollo
			.mutate({
				mutation: config.gql.update,
				variables: { input },
				fetchPolicy: 'no-cache',
				refetchQueries: config.gql.get
					? [
							{
								query: config.gql.get,
								variables: { id: currentData.id },
								fetchPolicy: 'network-only',
							},
						]
					: [],
				awaitRefetchQueries: true,
			})
			.pipe(
				map(result => {
					if (!result?.data) {
						throw new Error('Пустой ответ от сервера при обновлении');
					}

					if (!config.mapper.extractUpdateResponse) {
						throw new Error('extractUpdateResponse не определен');
					}

					const backendData = config.mapper.extractUpdateResponse(result.data);
					return config.mapper.backendToForm(backendData);
				}),
			)
			.subscribe({
				next: updatedData => {
					this.formData.set(updatedData);
					this.formSubmit.emit(data);
					this.formBase.handleSubmitSuccess(data);

					if (config.hooks?.onAfterUpdate) {
						config.hooks.onAfterUpdate(updatedData);
					}

					if (this.callback) {
						this.callback();
					}
				},
				error: error => {
					this.formBase.handleSubmitError(error, data);
				},
			});
	}

	public onFormCancel(): void {
		this.formCancel.emit();
	}

	public onFormReset(): void {
		this.formReset.emit();
	}

	/**
	 * Удаление сущности
	 * Вызывается извне компонента, если нужно удалить текущую сущность
	 */
	public async deleteEntity(): Promise<boolean> {
		const config = this.getConfig();
		const currentData = this.formData();

		if (!config.meta.canDelete) {
			throw new Error(`Удаление ${config.meta.entityName} не поддерживается`);
		}

		if (!currentData?.id) {
			throw new Error('ID формы не определен для удаления');
		}

		if (!config.gql.delete) {
			throw new Error('GQL mutation delete не определена');
		}

		if (!config.mapper.extractDeleteResponse) {
			throw new Error('extractDeleteResponse не определен');
		}

		try {
			const result = await this.apollo
				.mutate({
					mutation: config.gql.delete,
					variables: { id: currentData.id },
					fetchPolicy: 'no-cache',
				})
				.toPromise();

			if (!result?.data) {
				throw new Error('Пустой ответ от сервера при удалении');
			}

			const success = config.mapper.extractDeleteResponse(result.data);

			if (success && this.formBase) {
				this.formBase.showSuccessToast(`${config.meta.entityName} успешно удален!`);
			}

			return success;
		} catch (error) {
			if (this.formBase) {
				const errorMessage = error instanceof Error ? error.message : String(error);
				this.formBase.showErrorToast(
					`Ошибка при удалении ${config.meta.entityName}: ${errorMessage}`,
				);
			}
			throw error;
		}
	}
}
