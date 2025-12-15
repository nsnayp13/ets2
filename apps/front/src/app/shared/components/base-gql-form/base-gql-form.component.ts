import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	EventEmitter,
	inject,
	Input,
	OnInit,
	Output,
	ViewChild,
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
 * Базовый компонент для форм с GraphQL API
 * Обрабатывает загрузку, создание и обновление сущностей через GQL
 */
@Component({
	selector: 'ets-base-gql-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent],
	template: `
		<div *ngIf="isFormReady; else loadingTemplate" class="wh-full">
			<ets-form-base
				[autoRenderFields]="true"
				class="wh-full flex-col px-4 pb-4"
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
				<span>{{ loadingMessage }}</span>
			</div>
		</ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export abstract class BaseGqlFormComponent<
	TFormData extends { id?: number | null },
	TBackendResponse,
	TCreateInput = never,
	TUpdateInput = never,
> implements OnInit
{
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() initialData: TFormData | null = null;
	private _componentProps: { id?: number } | undefined;
	@Input()
	set componentProps(value: { id?: number } | undefined) {
		const previousId = this._componentProps?.id;
		const newId = value?.id;
		this._componentProps = value;

		// Если ID изменился и компонент уже инициализирован, загружаем данные
		// Проверяем что ID действительно изменился (был другой или не было)
		if (this._initialized && newId && newId !== previousId) {
			// Сбрасываем состояние формы перед загрузкой новых данных
			this.isFormReady = false;
			this.formData = null;
			this.isLoading = false;
			this.loadDataFromBackend(newId);
		}
	}
	get componentProps(): { id?: number } {
		return this._componentProps ?? {};
	}
	@Input() callback?: () => void;

	private _initialized = false;

	@Output() formSubmit = new EventEmitter<FormSubmitData<TFormData>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	public isLoading = false;
	public formData: TFormData | null = null;
	public isFormReady = false;
	public loadingMessage = 'Загрузка данных...';

	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<TFormData>;

	protected readonly apollo = inject(Apollo);
	protected readonly cdr = inject(ChangeDetectorRef);

	// Абстрактный метод - должен быть реализован в дочернем классе
	protected abstract getConfig(): GqlFormConfig<
		TFormData,
		TBackendResponse,
		TCreateInput,
		TUpdateInput
	>;

	// Геттер конфигурации формы для FormBaseComponent
	public get formConfig(): FormBaseConfig<TFormData> {
		const config = this.getConfig();
		const entityName = config.meta.entityName;
		const isEdit = !!this.formData?.id;

		return {
			formConfig: config.formConfig,
			initialData: this.formData,
			submitButtonText: isEdit ? 'Сохранить изменения' : `Создать ${entityName}`,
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
				showAutoToast: true,
			},
		};
	}

	// Геттер для ApolloClient, используемого в FormBaseComponent
	// Может быть переопределен в дочерних компонентах для использования Hasura Apollo Client
	get apolloClient(): ApolloClient {
		return this.apollo.client;
	}

	ngOnInit(): void {
		const config = this.getConfig();
		this.loadingMessage = config.meta.loadingMessage;
		this._initialized = true;

		if (this.componentProps?.id) {
			this.loadDataFromBackend(this.componentProps.id);
		} else if (this.initialData) {
			this.formData = this.initialData;
			this.isFormReady = true;
			this.cdr.detectChanges();
		} else {
			this.formData = config.meta.emptyFormData();
			this.isFormReady = true;
			this.cdr.detectChanges();
		}
	}

	private async loadDataFromBackend(id: number): Promise<void> {
		const config = this.getConfig();

		if (!config.gql.get) {
			throw new Error(`GQL query 'get' не определен в конфиге`);
		}

		this.isLoading = true;
		this.cdr.detectChanges();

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

			this.formData = formData;

			if (config.hooks?.onAfterLoad) {
				config.hooks.onAfterLoad(formData);
			}

			this.isFormReady = true;
			this.isLoading = false;
			this.cdr.detectChanges();
		} catch (error) {
			this.isFormReady = true;
			this.isLoading = false;
			this.cdr.detectChanges();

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

		if (this.formData?.id) {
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
					this.formData = createdData;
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
		if (!this.formData?.id) {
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
			id: this.formData.id,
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
								variables: { id: this.formData.id },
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
					this.formData = updatedData;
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
}
