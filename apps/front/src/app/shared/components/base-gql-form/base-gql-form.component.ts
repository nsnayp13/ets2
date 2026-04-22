import {
	ChangeDetectionStrategy,
	Component,
	computed,
	EventEmitter,
	inject,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	Output,
	signal,
	SimpleChanges,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo, QueryRef } from 'apollo-angular';
import { map, shareReplay, Subscription } from 'rxjs';
import {
	FormBaseComponent,
	FormBaseConfig,
	FormSubmitData,
} from '../form-base/form-base.component';
import { ApolloClient } from '@apollo/client';
import { GqlFormConfig } from './base-gql-form.config';

// Статический кэш для QueryRef запросов (предотвращает повторные запросы при пересоздании компонента)
const queryRefCache = new Map<string, QueryRef<unknown, { id: number }>>();
// Кэш для отслеживания активных запросов (предотвращает параллельные запросы)
const activeRequests = new Set<string>();

/**
 * Базовый компонент для форм с GraphQL API
 * Обрабатывает загрузку, создание и обновление сущностей через GQL
 */
@Component({
	selector: 'ets-base-gql-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent],
	template: `
		<div *ngIf="isFormReady(); else loadingTemplate" class="wh-full">
			<ets-form-base
				[autoRenderFields]="true"
				class="wh-full flex-col px-4 pb-4"
				[config]="formConfig()"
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
				<span>{{ loadingMessage() }}</span>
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
	>
	implements OnInit, OnChanges, OnDestroy
{
	@Input() isEditMode = false;
	@Input() loading = false;
	@Input() initialData: TFormData | null = null;
	@Input() componentProps: { id?: number } | undefined;
	@Input() callback?: () => void;

	private _lastLoadedId: number | undefined;
	private _isLoading = false;
	private _initialized = false;
	private _currentQueryRef: QueryRef<unknown, { id: number }> | undefined;
	private _subscription: Subscription | undefined;

	@Output() formSubmit = new EventEmitter<FormSubmitData<TFormData>>();
	@Output() formCancel = new EventEmitter<void>();
	@Output() formReset = new EventEmitter<void>();

	public readonly isLoading = signal(false);
	public readonly formData = signal<TFormData | null>(null);
	public readonly isFormReady = signal(false);
	public readonly loadingMessage = signal('Загрузка данных...');

	@ViewChild(FormBaseComponent) formBase!: FormBaseComponent<TFormData>;

	protected readonly apollo = inject(Apollo);

	// Абстрактный метод - должен быть реализован в дочернем классе
	protected abstract getConfig(): GqlFormConfig<
		TFormData,
		TBackendResponse,
		TCreateInput,
		TUpdateInput
	>;

	// Кэш для formConfig, чтобы избежать пересоздания объекта
	private _cachedFormConfig: FormBaseConfig<TFormData> | undefined;
	private _cachedFormDataRef: TFormData | null | undefined = undefined;

	// Computed сигнал конфигурации формы для FormBaseComponent
	public readonly formConfig = computed<FormBaseConfig<TFormData>>(() => {
		const config = this.getConfig();
		const entityName = config.meta.entityName;
		const currentFormData = this.formData();
		const isEdit = !!currentFormData?.id;

		// Проверяем, изменилась ли ссылка на formData
		// Если ссылка та же, возвращаем кэшированный объект
		if (currentFormData === this._cachedFormDataRef && this._cachedFormConfig !== undefined) {
			return this._cachedFormConfig;
		}

		// Создаем новый объект только если formData изменился
		const newConfig: FormBaseConfig<TFormData> = {
			formConfig: config.formConfig,
			initialData: currentFormData,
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

		// Обновляем кэш
		this._cachedFormConfig = newConfig;
		this._cachedFormDataRef = currentFormData;

		return newConfig;
	});

	// Геттер для ApolloClient, используемого в FormBaseComponent
	get apolloClient(): ApolloClient {
		return this.apollo.client;
	}

	ngOnInit(): void {
		const config = this.getConfig();
		this.loadingMessage.set(config.meta.loadingMessage);
		this._initialized = true;

		// Обрабатываем начальные данные
		if (this.componentProps?.id) {
			// Загружаем данные при инициализации, если есть ID
			this.handleComponentPropsChange(this.componentProps.id, undefined);
		} else if (this.initialData) {
			this.formData.set(this.initialData);
			this.isFormReady.set(true);
		} else {
			// Создаем пустую форму, если нет ID и initialData
			this.formData.set(config.meta.emptyFormData());
			this.isFormReady.set(true);
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		// Обрабатываем изменения componentProps только после инициализации
		if (changes['componentProps'] && this._initialized) {
			const previousValue = changes['componentProps'].previousValue;
			const currentValue = changes['componentProps'].currentValue;

			const previousId = previousValue?.id;
			const newId = currentValue?.id;

			// Переход из режима редактирования в создание (id -> undefined/null)
			if (previousId != null && newId == null) {
				this.resetToCreateState();
				return;
			}

			// Если componentProps стал undefined, также сбрасываем в create-режим
			if (!currentValue) {
				this.resetToCreateState();
				return;
			}

			// Загружаем данные только если ID действительно изменился
			// Проверяем и по значению, и по ссылке объекта (если объект тот же, но id изменился)
			const idChanged = newId !== undefined && newId !== previousId;
			const isNewRequest = newId !== undefined && newId !== this._lastLoadedId;

			// Дополнительная проверка: если объект тот же, но id не изменился, не делаем запрос
			const isSameObject = previousValue === currentValue && previousId === newId;

			if (idChanged && isNewRequest && !isSameObject) {
				this.handleComponentPropsChange(newId, previousId);
			}
		}
	}

	private resetToCreateState(): void {
		const config = this.getConfig();

		// Останавливаем активную подписку edit-запроса, чтобы поздний ответ не перезатер create-форму
		if (this._subscription) {
			this._subscription.unsubscribe();
			this._subscription = undefined;
		}

		this._currentQueryRef = undefined;
		this._lastLoadedId = undefined;
		this._isLoading = false;
		this.isLoading.set(false);
		this.formData.set(config.meta.emptyFormData());
		this.isFormReady.set(true);
	}

	private handleComponentPropsChange(newId: number, _previousId: number | undefined): void {
		// Проверяем локальные флаги
		if (newId === this._lastLoadedId || this._isLoading) {
			return;
		}

		this._lastLoadedId = newId;

		// Сбрасываем состояние формы перед загрузкой новых данных
		this.isFormReady.set(false);
		this.formData.set(null);
		this.isLoading.set(false);
		this.loadDataFromBackend(newId);
	}

	private loadDataFromBackend(id: number): void {
		const config = this.getConfig();

		if (!config.gql.get) {
			throw new Error(`GQL query 'get' не определен в конфиге`);
		}

		// Предотвращаем параллельные запросы
		if (this._isLoading) {
			return;
		}

		// Создаем уникальный ключ для кэширования запроса
		// Используем имя класса компонента + ID для уникальности
		const componentName = this.constructor.name;
		const cacheKey = `${componentName}_${id}`;

		// Проверяем, есть ли уже QueryRef в кэше
		let queryRef = queryRefCache.get(cacheKey);

		// Если QueryRef уже существует, просто подписываемся на него
		if (queryRef) {
			// Помечаем запрос как активный, если еще не помечен
			if (!activeRequests.has(cacheKey)) {
				activeRequests.add(cacheKey);
			}
			// Подписываемся на существующий QueryRef
			this.subscribeToQuery(queryRef, config, cacheKey);
			return;
		}

		// Создаем новый запрос
		this._isLoading = true;
		this.isLoading.set(true);

		// Помечаем запрос как активный
		activeRequests.add(cacheKey);

		if (!queryRef) {
			// Создаем новый watchQuery с кэшированием
			// Используем cache-and-network для получения свежих данных
			queryRef = this.apollo.watchQuery({
				query: config.gql.get,
				variables: { id },
				fetchPolicy: 'cache-and-network', // Сначала кэш (быстро), потом сеть (свежие данные)
				errorPolicy: 'all',
			});

			// Кэшируем QueryRef
			queryRefCache.set(cacheKey, queryRef);

			// Очищаем кэш через 5 минут, чтобы не накапливать старые запросы
			setTimeout(
				() => {
					queryRefCache.delete(cacheKey);
					activeRequests.delete(cacheKey);
				},
				5 * 60 * 1000,
			);
		}

		this._currentQueryRef = queryRef;
		this.subscribeToQuery(queryRef, config, cacheKey);
	}

	private subscribeToQuery(
		queryRef: QueryRef<unknown, { id: number }>,
		config: GqlFormConfig<TFormData, TBackendResponse, TCreateInput, TUpdateInput>,
		cacheKey: string,
	): void {
		// Отписываемся от предыдущей подписки, если она есть
		if (this._subscription) {
			this._subscription.unsubscribe();
		}

		// Используем shareReplay для предотвращения дублирования подписок
		this._subscription = queryRef.valueChanges
			.pipe(
				shareReplay({ bufferSize: 1, refCount: false }), // Кэшируем последнее значение, не отписываемся автоматически
				map(result => {
					if (!result?.data) {
						throw new Error('Пустой ответ от сервера');
					}
					return result.data;
				}),
			)
			.subscribe({
				next: data => {
					const backendData = config.mapper.extractGetResponse(data);
					const formData = config.mapper.backendToForm(backendData);

					// Обновляем formData только если данные действительно изменились
					const currentFormData = this.formData();
					if (JSON.stringify(currentFormData) !== JSON.stringify(formData)) {
						this.formData.set(formData);
					}

					if (config.hooks?.onAfterLoad) {
						config.hooks.onAfterLoad(formData);
					}

					this.isFormReady.set(true);
					this.isLoading.set(false);
					this._isLoading = false;
					// Удаляем из активных запросов после успешной загрузки
					activeRequests.delete(cacheKey);
				},
				error: error => {
					this.isFormReady.set(true);
					this.isLoading.set(false);
					this._isLoading = false;
					// Удаляем из активных запросов при ошибке
					activeRequests.delete(cacheKey);

					if (this.formBase) {
						const errorMessage = error instanceof Error ? error.message : String(error);
						this.formBase.showErrorToast(
							`Ошибка при загрузке данных ${config.meta.entityName}: ${errorMessage}`,
						);
					}
				},
			});
	}

	ngOnDestroy(): void {
		// Отписываемся от подписки при уничтожении компонента
		if (this._subscription) {
			this._subscription.unsubscribe();
			this._subscription = undefined;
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

		if (this.formData()?.id) {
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
					// Обновляем formData только если данные изменились
					const currentFormData = this.formData();
					if (JSON.stringify(currentFormData) !== JSON.stringify(createdData)) {
						this.formData.set(createdData);
					}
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
		const currentFormData = this.formData();
		if (!currentFormData?.id) {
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
			id: currentFormData.id,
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
								variables: { id: currentFormData.id },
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
					// Обновляем formData только если данные изменились
					const currentFormData = this.formData();
					if (JSON.stringify(currentFormData) !== JSON.stringify(updatedData)) {
						this.formData.set(updatedData);
					}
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
