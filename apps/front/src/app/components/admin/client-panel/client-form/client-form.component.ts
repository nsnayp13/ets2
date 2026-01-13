import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseGqlFormComponent } from '../../../../shared/components/base-gql-form/base-gql-form.component';
import { FormBaseComponent } from '../../../../shared/components/form-base/form-base.component';
import { HASURA_APOLLO_CLIENT } from '../../../../app.config';
import { ClientOutput, ClientPatchInput } from '@common/back-gql/graphql';
import { ApolloClient, gql } from '@apollo/client';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { GqlFormConfig } from '../../../../shared/components/base-gql-form/base-gql-form.config';
import {
	createFormConfig,
	createNumberField,
	createStringField,
	createCallbackConstraintField,
} from '../../../../shared/components/form-base/form-config.helper';
import { TypedFormConfig } from '../../../../shared/components/form-base/form-builder.interface';
import {
	setHasuraApolloClient,
	setBackendApolloClient,
	createDepartmentConstraintField,
} from '../../../../shared/components/form-base/form-hasura.helper';
import {
	GET_CLIENT,
	PATCH_CLIENT,
	GetClientResponse,
	PatchClientResponse,
} from './client-form.graphql';
import { SalesSummaryWidgetComponent } from '../sales-summary-widget/sales-summary-widget.component';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';

// Интерфейс данных формы клиента
export interface ClientFormData {
	id?: number | null;
	potential?: number | null;
	departmentId?: number | null;
	responsibleId?: number | null;
	param1?: string | null;
	param2?: string | null;
	param3?: string | null;
	param4?: string | null;
	param5?: string | null;
	param6?: string | null;
	param7?: string | null;
	param8?: string | null;
	param9?: string | null;
	param10?: string | null;
}

// GraphQL запросы для поиска пользователей (через основной GraphQL API)
const SEARCH_USERS = gql`
	query SearchUsers($filter: UserFilterInput) {
		users(filter: $filter) {
			id
			name
			secondName
			lastName
			isFake
		}
	}
`;

@Component({
	selector: 'ets-client-form',
	standalone: true,
	imports: [CommonModule, FormBaseComponent, SalesSummaryWidgetComponent],
	templateUrl: './client-form.component.html',
	styleUrl: './client-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientFormComponent
	extends BaseGqlFormComponent<ClientFormData, ClientOutput, never, ClientPatchInput>
	implements TabbedComponent
{
	private readonly hasuraApollo = inject(HASURA_APOLLO_CLIENT);
	private readonly mainApollo = inject(Apollo);
	private readonly userStore = inject(UserSignalStore);

	constructor() {
		super();
		setHasuraApolloClient(this.hasuraApollo);
		setBackendApolloClient(this.mainApollo);
	}

	override get apolloClient(): ApolloClient {
		return this.hasuraApollo;
	}

	getTabsConfig(): TabConfig[] | null {
		// По умолчанию только один таб "Информация"
		return null;
	}

	// Геттер для безопасного доступа к componentProps для sales-summary-widget
	get salesSummaryProps(): { id: number; clientId: number } | null {
		if (!this.componentProps?.id) {
			return null;
		}
		return {
			id: this.componentProps.id,
			clientId: this.componentProps.id,
		};
	}

	/**
	 * Проверяет, может ли пользователь редактировать поле responsibleId.
	 *
	 * Логика (как в старом проекте):
	 * 1. Если ответственный = текущий пользователь → можно редактировать (взять на себя)
	 * 2. Если ответственного нет (null) → можно взять на себя
	 * 3. Если ответственный != текущий пользователь → проверяем наличие компонента 'changeResponsible' в componentRights
	 *
	 * componentRights - это список компонентов, к которым у пользователя есть доступ.
	 * Если компонент есть в массиве - есть право, если нет - нет права.
	 *
	 * @param fieldName - имя поля (например, "responsibleId")
	 * @param currentValue - текущее значение поля в форме
	 * @returns true если можно редактировать, false иначе
	 */
	/**
	 * Проверяет, может ли пользователь редактировать поле responsibleId.
	 *
	 * Логика (как в старом проекте):
	 * 1. Проверяем права пользователя на компонент 'changeResponsible'
	 *    Если есть право → можно редактировать
	 * 2. Если прав нет, проверяем можно ли сменить с фейкового на реального
	 *    Если текущий ответственный фейковый (isFake === true) → можно сменить
	 * 3. Иначе → нельзя редактировать
	 *
	 * componentRights - это список компонентов, к которым у пользователя есть доступ.
	 * Если компонент есть в массиве - есть право, если нет - нет права.
	 *
	 * @param currentValue - текущее значение поля responsibleId в форме
	 * @returns Promise<boolean> - true если можно редактировать, false иначе
	 */
	private async canEditResponsibleField(currentValue?: number | null): Promise<boolean> {
		const user = this.userStore.user();

		// 1. Проверяем права пользователя на компонент 'changeResponsible'
		if (user?.componentRights) {
			const hasChangeResponsibleRight = user.componentRights.some(
				component => component.name === 'changeResponsible',
			);
			if (hasChangeResponsibleRight) {
				return true;
			}
		}

		// 2. Если прав нет, проверяем можно ли сменить с фейкового на реального
		// Проверяем исходное значение из модели, а не текущее значение формы
		if (currentValue) {
			try {
				// Получаем информацию о текущем ответственном из apollo cache
				// Все пользователи уже загружены в apollo при старте приложения
				// Используем cache-first, чтобы сначала проверить кэш, если нет - сделаем запрос
				const result = await firstValueFrom(
					this.mainApollo.query<{
						users?: Array<{ id: number; isFake?: boolean | null }>;
					}>({
						query: SEARCH_USERS,
						variables: {
							filter: { ids: [currentValue] },
						},
						fetchPolicy: 'cache-first', // Сначала проверяем кэш, если нет - делаем запрос
					}),
				);

				if (result.data?.users) {
					const currentManager = result.data.users.find(u => u.id === currentValue);
					// Если текущий выбранный менеджер фейковый, можно сменить
					if (currentManager && currentManager.isFake === true) {
						return true;
					}
				}
			} catch {
				// Если не удалось получить информацию о пользователе, запрещаем редактирование
				return false;
			}
		}

		// 3. Иначе → нельзя редактировать
		return false;
	}

	protected getConfig(): GqlFormConfig<ClientFormData, ClientOutput, never, ClientPatchInput> {
		// Создаем конфигурацию внутри компонента, чтобы иметь доступ к Apollo Client
		const mainApollo = this.mainApollo;

		// Конфигурация полей формы
		const ClientFormFieldsConfig: TypedFormConfig<ClientFormData> = createFormConfig({
			id: createNumberField('ID', {
				hidden: true,
			}),
			departmentId: createDepartmentConstraintField('Подразделение', {
				placeholder: 'Выберите подразделение',
				required: true,
			}),
			responsibleId: createCallbackConstraintField(
				'Ответственный',
				async (searchTerm: string) => {
					interface UserSearchResult {
						id: number;
						name?: string | null;
						secondName?: string | null;
						lastName?: string | null;
					}
					try {
						const result = await firstValueFrom(
							mainApollo.query({
								query: SEARCH_USERS,
								variables: {
									filter: searchTerm ? {} : {},
								},
								fetchPolicy: 'network-only',
							}),
						);
						const users = ((result.data as { users?: UserSearchResult[] })?.users ||
							[]) as UserSearchResult[];
						return users
							.filter((user: UserSearchResult) =>
								searchTerm
									? user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
										user.secondName
											?.toLowerCase()
											.includes(searchTerm.toLowerCase()) ||
										user.lastName
											?.toLowerCase()
											.includes(searchTerm.toLowerCase())
									: true,
							)
							.map((user: UserSearchResult) => {
								const name = user.name || '';
								const secondName = user.secondName || '';
								const lastName = user.lastName || '';
								const fullName = [name, secondName, lastName]
									.filter(Boolean)
									.join(' ')
									.trim();
								return {
									value: user.id,
									label: fullName || `ID: ${user.id}`,
								};
							});
					} catch {
						return [];
					}
				},
				async (id: string | number) => {
					try {
						const result = await firstValueFrom(
							mainApollo.query({
								query: SEARCH_USERS,
								variables: {
									filter: { ids: [Number(id)] },
								},
								fetchPolicy: 'network-only',
							}),
						);
						interface UserSearchResult {
							id: number;
							name?: string | null;
							secondName?: string | null;
							lastName?: string | null;
						}
						const users = ((result.data as { users?: UserSearchResult[] })?.users ||
							[]) as UserSearchResult[];
						return users.map((user: UserSearchResult) => {
							const name = user.name || '';
							const secondName = user.secondName || '';
							const lastName = user.lastName || '';
							const fullName = [name, secondName, lastName]
								.filter(Boolean)
								.join(' ')
								.trim();
							return {
								value: user.id,
								label: fullName || `ID: ${user.id}`,
							};
						});
					} catch {
						return [];
					}
				},
				{
					placeholder: 'Введите имя пользователя для поиска',
					required: true,
					minSearchLength: 0,
				},
			),
			potential: createNumberField('Потенциал', {
				placeholder: 'Введите потенциал',
				required: false,
			}),
			param1: createStringField('Параметр 1', {
				placeholder: 'Введите параметр 1',
				required: false,
			}),
			param2: createStringField('Параметр 2', {
				placeholder: 'Введите параметр 2',
				required: false,
			}),
			param3: createStringField('Параметр 3', {
				placeholder: 'Введите параметр 3',
				required: false,
			}),
			param4: createStringField('Параметр 4', {
				placeholder: 'Введите параметр 4',
				required: false,
			}),
			param5: createStringField('Параметр 5', {
				placeholder: 'Введите параметр 5',
				required: false,
			}),
			param6: createStringField('Параметр 6', {
				placeholder: 'Введите параметр 6',
				required: false,
			}),
			param7: createStringField('Параметр 7', {
				placeholder: 'Введите параметр 7',
				required: false,
			}),
			param8: createStringField('Параметр 8', {
				placeholder: 'Введите параметр 8',
				required: false,
			}),
			param9: createStringField('Параметр 9', {
				placeholder: 'Введите параметр 9',
				required: false,
			}),
			param10: createStringField('Параметр 10', {
				placeholder: 'Введите параметр 10',
				required: false,
			}),
		});

		// Полная конфигурация формы с GQL запросами и мапперами
		return {
			formConfig: ClientFormFieldsConfig,
			gql: {
				get: GET_CLIENT,
				update: PATCH_CLIENT,
			},
			mapper: {
				backendToForm: (backend: ClientOutput): ClientFormData => {
					// Извлекаем param1-param10 из info JSON объекта
					const info = backend.info as Record<string, unknown> | null | undefined;
					return {
						id: backend.id,
						potential: backend.potential ?? null,
						departmentId: backend.departmentId ?? null,
						responsibleId: backend.responsibleId ?? null,
						param1: (info?.['param1'] as string) ?? null,
						param2: (info?.['param2'] as string) ?? null,
						param3: (info?.['param3'] as string) ?? null,
						param4: (info?.['param4'] as string) ?? null,
						param5: (info?.['param5'] as string) ?? null,
						param6: (info?.['param6'] as string) ?? null,
						param7: (info?.['param7'] as string) ?? null,
						param8: (info?.['param8'] as string) ?? null,
						param9: (info?.['param9'] as string) ?? null,
						param10: (info?.['param10'] as string) ?? null,
					};
				},
				formToUpdateInput: (form: ClientFormData): ClientPatchInput => {
					if (!form.id) {
						throw new Error('ID клиента обязателен для обновления');
					}
					// Собираем param1-param10 обратно в info JSON объект
					const info: Record<string, string | null> = {};
					if (form.param1 !== null && form.param1 !== undefined)
						info['param1'] = form.param1;
					if (form.param2 !== null && form.param2 !== undefined)
						info['param2'] = form.param2;
					if (form.param3 !== null && form.param3 !== undefined)
						info['param3'] = form.param3;
					if (form.param4 !== null && form.param4 !== undefined)
						info['param4'] = form.param4;
					if (form.param5 !== null && form.param5 !== undefined)
						info['param5'] = form.param5;
					if (form.param6 !== null && form.param6 !== undefined)
						info['param6'] = form.param6;
					if (form.param7 !== null && form.param7 !== undefined)
						info['param7'] = form.param7;
					if (form.param8 !== null && form.param8 !== undefined)
						info['param8'] = form.param8;
					if (form.param9 !== null && form.param9 !== undefined)
						info['param9'] = form.param9;
					if (form.param10 !== null && form.param10 !== undefined)
						info['param10'] = form.param10;
					return {
						id: form.id,
						potential: form.potential ?? undefined,
						departmentId: form.departmentId ?? undefined,
						responsibleId: form.responsibleId ?? undefined,
						info: Object.keys(info).length > 0 ? info : undefined,
					};
				},
				extractGetResponse: (response: GetClientResponse): ClientOutput => {
					if (!response.client) {
						throw new Error('Клиент не найден');
					}
					return response.client;
				},
				extractUpdateResponse: (response: PatchClientResponse): ClientOutput =>
					response.patchClient,
			},
			meta: {
				entityName: 'клиент',
				loadingMessage: 'Загрузка данных клиента...',
				canCreate: false,
				emptyFormData: (): ClientFormData => ({
					potential: null,
					departmentId: null,
					responsibleId: null,
					param1: null,
					param2: null,
					param3: null,
					param4: null,
					param5: null,
					param6: null,
					param7: null,
					param8: null,
					param9: null,
					param10: null,
				}),
			},
			hooks: {
				onAfterLoad: async (formData: ClientFormData) => {
					// После загрузки данных проверяем права на редактирование поля "Ответственный"
					// Логика (как в старом проекте):
					// 1. Если есть право 'changeResponsible' → можно редактировать
					// 2. Если нет права, но текущий ответственный фейковый → можно сменить
					// 3. Иначе → нельзя редактировать
					const canEditResponsible = await this.canEditResponsibleField(
						formData.responsibleId,
					);

					if (!canEditResponsible && this.formBase?.form) {
						const control = this.formBase.form.get('responsibleId');
						if (control && control.enabled) {
							control.disable();
						}
					} else if (canEditResponsible && this.formBase?.form) {
						const control = this.formBase.form.get('responsibleId');
						if (control && control.disabled) {
							control.enable();
						}
					}
				},
			},
		};
	}
}
