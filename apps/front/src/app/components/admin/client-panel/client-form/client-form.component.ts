import { ChangeDetectionStrategy, Component, inject, TemplateRef } from '@angular/core';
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
	createConstraintField,
	createBooleanField,
} from '../../../../shared/components/form-base/form-config.helper';
import { TypedFormConfig } from '../../../../shared/components/form-base/form-builder.interface';
import {
	setHasuraApolloClient,
	setBackendApolloClient,
	createDepartmentConstraintField,
} from '../../../../shared/components/form-base/form-hasura.helper';
import { createConstraintArrayField } from '../../../../shared/components/form-base/form-config.helper';
import { FieldController } from '../../../../shared/components/form-base/field-controller';
import {
	GET_CLIENT,
	PATCH_CLIENT,
	GetClientResponse,
	PatchClientResponse,
} from './client-form.graphql';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';

// Интерфейс данных формы клиента
export interface ClientFormData {
	id?: number | null;
	potential?: number | null;
	departmentId?: number | null;
	responsibleId?: number | null;
	typeServiceIds?: number[];
	statusId?: number | null;
	statusBrakComment?: string | null;
	completless?: boolean | null;
	description?: string | null;
	param1?: number[] | null; // Специализация тип (массив ID)
	param2?: string | null;
	param3?: string | null;
	param4?: string | null;
	param5?: string | null;
	param6?: string | null;
	param7?: number | null; // КПП/месяц (ID из списка)
	param8?: string | null;
	param9?: number | null;
	param10?: number | null; // ДВС/месяц (ID из списка)
	param11?: boolean | null; // Сами закупают запчасти?
	param14?: boolean | null; // Сами ремонтируют КПП?
	param30?: number[] | null; // Специализация (Европа, Отечественные, Китай, Америка)
	site?: string | null;
	automodelId?: number[] | null; // Марки автомобилей (массив ID)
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
	imports: [CommonModule, FormBaseComponent],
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

	// Шаблон для кастомного расположения полей
	public template: TemplateRef<unknown> | null = null;

	/**
	 * Управление видимостью полей на основе типа сервиса
	 * @param controller - FieldController для управления полями
	 * @param typeServiceIds - Массив ID типов сервисов
	 * @param formData - Данные формы (опционально, для проверки текущих значений полей)
	 */
	private updateFieldsVisibilityByTypeService(
		controller: FieldController<ClientFormData>,
		typeServiceIds: number[],
		formData?: ClientFormData,
	): void {
		// Проверяем наличие типов сервисов
		const isSTO = typeServiceIds.includes(3) || typeServiceIds.includes(4); // СТО общего назначения или СТО агрегатная мастерская
		const isAutopark = typeServiceIds.includes(12); // Автопарк

		// Управление видимостью полей для СТО
		if (isSTO) {
			controller.show('param1'); // Специализация тип
			controller.show('param30'); // Специализация (Европа/Отечественные/Китай/Америка)

			// Если передан formData, проверяем текущие значения для param7 и param10
			if (formData) {
				const param1Value = formData.param1 || [];
				if (param1Value.includes(1)) {
					controller.show('param7'); // КПП/месяц
				}
				if (param1Value.includes(4)) {
					controller.show('param10'); // ДВС/месяц
				}
			}
			// Если formData не передан, param7 и param10 управляются через param1 (onValueChange)
		} else {
			controller.hide('param1');
			controller.hide('param7');
			controller.hide('param10');
			controller.hide('param30');
		}

		// Управление видимостью полей для Автопарка
		if (isAutopark) {
			controller.show('param9'); // Количество единиц техники
			controller.show('param14'); // Сами ремонтируют КПП?
			controller.show('automodelId'); // Марки автомобилей

			// Если передан formData, проверяем текущее значение для param11
			if (formData && formData.param14 === false) {
				controller.show('param11'); // Сами закупают запчасти?
			}
		} else {
			controller.hide('param9');
			controller.hide('param14');
			controller.hide('param11');
			controller.hide('automodelId');
		}
	}

	constructor() {
		super();
		setHasuraApolloClient(this.hasuraApollo);
		setBackendApolloClient(this.mainApollo);
	}

	override get apolloClient(): ApolloClient {
		return this.hasuraApollo;
	}

	getTabsConfig(): TabConfig[] | null {
		// Табы для формы клиента: Информация, Встречи, История
		return [
			{ value: '0', label: 'Информация' },
			{ value: '1', label: 'Встречи' },
			{ value: '2', label: 'История' },
		];
	}

	// Обработчик инициализации шаблона полей
	public onTemplateInit(template: TemplateRef<unknown>): void {
		this.template = template;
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
			typeServiceIds: createConstraintArrayField(
				'Тип',
				[
					{ value: 1, label: 'Магазин / Перекуп' },
					{ value: 3, label: 'СТО общего назначения' },
					{ value: 4, label: 'СТО агрегатная мастерская' },
					{ value: 10, label: 'Спецтехника' },
					{ value: 12, label: 'Автопарк' },
				],
				{
					placeholder: 'Выберите типы сервисов',
					required: true,
					onValueChange: ({ value, controller }) => {
						const ctrl = controller as FieldController<ClientFormData>;
						const typeServiceIds = (value as number[]) || [];
						this.updateFieldsVisibilityByTypeService(ctrl, typeServiceIds);
					},
				},
			),
			completless: createBooleanField('Доборщик', {
				placeholder: 'Доборщик',
				required: false,
			}),
			statusId: createConstraintField(
				'Статус',
				[
					{ value: 1, label: 'Действующий' },
					{ value: 9, label: 'Разовый' },
					{ value: 2, label: 'Забракованный' },
					{ value: 7, label: 'Нет контактов' },
					{ value: 4, label: 'Архивный' },
				],
				{
					placeholder: 'Выберите статус',
					required: true,
					onValueChange: ({ value, controller }) => {
						const ctrl = controller as FieldController<ClientFormData>;
						const statusId = value as number | null;

						// Показываем поле "Причина бракования" только если статус = 2 (Забракованный)
						if (statusId === 2) {
							ctrl.show('statusBrakComment');
							ctrl.setRequired('statusBrakComment', true); // Делаем обязательным
						} else {
							ctrl.hide('statusBrakComment');
							ctrl.setRequired('statusBrakComment', false); // Делаем необязательным
						}
					},
				},
			),
			statusBrakComment: createStringField('Причина бракования', {
				placeholder: 'Укажите причину бракования',
				required: false,
				hidden: true, // Скрыто по умолчанию, показывается только при статусе = 2
			}),
			potential: createNumberField(
				'Потенциал (предполагаемая максимальная ежемесячная сумма заказов)',
				{
					placeholder: 'Введите потенциал',
					required: true,
				},
			),
			description: createStringField(
				'Особенности взаимодействия с клиентом (лояльность, проблемные моменты и т.д.)',
				{
					placeholder: 'Не указано',
					required: false,
					textarea: true,
					textareaRows: 4,
					textareaAutoResize: true,
				},
			),
			param1: createConstraintArrayField(
				'Специализация тип',
				[
					{ value: 1, label: 'КПП' },
					{ value: 2, label: 'Редукторы' },
					{ value: 3, label: 'Сцепление' },
					{ value: 4, label: 'Моторка' },
				],
				{
					placeholder: 'Выберите специализацию',
					required: false,
					hidden: true, // Скрыто по умолчанию, показывается только для СТО
					onValueChange: ({ value, controller }) => {
						const ctrl = controller as FieldController<ClientFormData>;
						const specializationIds = (value as number[]) || [];

						// Показываем поле "КПП/месяц" только если выбрана специализация "КПП" (id=1)
						if (specializationIds.includes(1)) {
							ctrl.show('param7');
						} else {
							ctrl.hide('param7');
						}

						// Показываем поле "ДВС/месяц" только если выбрана специализация "Моторка" (id=4)
						if (specializationIds.includes(4)) {
							ctrl.show('param10');
						} else {
							ctrl.hide('param10');
						}
					},
				},
			),
			param2: createStringField('Наличие и описание склада', {
				placeholder: 'Да/нет; Описание',
				required: false,
				minLength: 2,
				textarea: true,
				textareaRows: 4,
				textareaAutoResize: true,
			}),
			param3: createStringField('Описание работы с конкурентами', {
				placeholder: 'Не указано',
				required: false,
			}),
			param4: createStringField('Точки роста продаж', {
				placeholder:
					'Что сделать, чтобы клиент работал с нами? Что сделать для увелечения оборота?',
				required: false,
				minLength: 2,
				textarea: true,
				textareaRows: 4,
				textareaAutoResize: true,
			}),
			param5: createStringField('ЛПР', {
				placeholder:
					'Как принимаются решения в компании по работе с поставщиком, лицо принимающее решение',
				required: false,
				minLength: 2,
				textarea: true,
				textareaRows: 4,
				textareaAutoResize: true,
			}),
			param6: createStringField('Количество постов', {
				placeholder: 'Не указано',
				required: false,
			}),
			param7: createConstraintField(
				'КПП/месяц',
				[
					{ value: 1, label: '1' },
					{ value: 2, label: '2' },
					{ value: 3, label: '3' },
					{ value: 4, label: '4' },
					{ value: 5, label: '5' },
					{ value: 6, label: '6' },
					{ value: 7, label: '7' },
					{ value: 8, label: '8' },
					{ value: 9, label: '9' },
					{ value: 10, label: '10' },
					{ value: 11, label: 'более 10' },
					{ value: 100, label: 'Нет информации' },
				],
				{
					placeholder: 'Выберите количество',
					required: false,
					hidden: true, // Скрыто по умолчанию, показывается только для СТО
				},
			),
			param8: createStringField('Агрегатчики', {
				placeholder: 'Не указано',
				required: false,
			}),
			param9: createNumberField('Количество единиц техники', {
				placeholder: 'Не указано',
				required: false,
				hidden: true, // Скрыто по умолчанию, показывается только для Автопарка
			}),
			param10: createConstraintField(
				'ДВС/месяц',
				[
					{ value: 1, label: '1' },
					{ value: 2, label: '2' },
					{ value: 3, label: '3' },
					{ value: 4, label: '4' },
					{ value: 5, label: '5' },
					{ value: 6, label: '6' },
					{ value: 7, label: '7' },
					{ value: 8, label: '8' },
					{ value: 9, label: '9' },
					{ value: 10, label: '10' },
					{ value: 11, label: 'более 10' },
					{ value: 100, label: 'Нет информации' },
				],
				{
					placeholder: 'Выберите количество',
					required: false,
					hidden: true, // Скрыто по умолчанию, показывается только для СТО
				},
			),
			param11: createBooleanField('Сами закупают запчасти?', {
				placeholder: 'Сами закупают запчасти',
				required: false,
				hidden: true, // Скрыто по умолчанию, показывается только для Автопарка при param14 === false
			}),
			param14: createBooleanField('Сами ремонтируют КПП?', {
				placeholder: 'Сами ремонтируют КПП',
				required: false,
				hidden: true, // Скрыто по умолчанию, показывается только для Автопарка
				onValueChange: ({ value, controller }) => {
					const ctrl = controller as FieldController<ClientFormData>;
					const param14Value = value as boolean | null;

					// Показываем поле "Сами закупают запчасти?" только если param14 === false
					if (param14Value === false) {
						ctrl.show('param11');
					} else {
						ctrl.hide('param11');
					}
				},
			}),
			param30: createConstraintArrayField(
				'Специализация',
				[
					{ value: 1, label: 'Европа' },
					{ value: 2, label: 'Отечественные' },
					{ value: 3, label: 'Китай' },
					{ value: 4, label: 'Америка' },
				],
				{
					placeholder: 'Выберите специализацию',
					required: false,
					hidden: true, // Скрыто по умолчанию, показывается только для СТО
				},
			),
			site: createStringField('Сайт', {
				placeholder: 'Не указан',
				required: false,
			}),
			automodelId: createConstraintArrayField(
				'Марки автомобилей',
				[
					{ value: 1, label: 'Iveco' },
					{ value: 2, label: 'Man' },
					{ value: 3, label: 'Volvo' },
					{ value: 5, label: 'Renault' },
					{ value: 6, label: 'Mercedes' },
					{ value: 7, label: 'Kamaz' },
					{ value: 8, label: 'Daf' },
					{ value: 9, label: 'Scania' },
					{ value: 0, label: 'Другие' },
				],
				{
					placeholder: 'Выберите марки автомобилей',
					required: false,
					hidden: true, // Скрыто по умолчанию, показывается только для Автопарка
				},
			),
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
					// Извлекаем typeServiceIds из массива typeService
					const typeServiceIds =
						backend.typeService &&
						Array.isArray(backend.typeService) &&
						backend.typeService.length > 0
							? backend.typeService.map(ts => ts.id)
							: [];
					return {
						id: backend.id,
						potential: backend.potential ?? null,
						departmentId: backend.departmentId ?? null,
						responsibleId: backend.responsibleId ?? null,
						typeServiceIds,
						// Новые поля из бэкенда (как в Symfony проекте)
						statusId: backend.statusId ?? null,
						statusBrakComment: backend.statusBrakComment ?? null,
						completless: backend.completless ?? null,
						description: backend.description ?? null,
						param1: Array.isArray(info?.['specialization_id'])
							? (info?.['specialization_id'] as number[])
							: info?.['param1']
								? [info?.['param1'] as number]
								: null,
						param2: (info?.['param2'] as string) ?? null,
						param3: (info?.['param3'] as string) ?? null,
						param4: (info?.['param4'] as string) ?? null,
						param5: (info?.['param5'] as string) ?? null,
						param6: (info?.['param6'] as string) ?? null,
						param7: (info?.['param7'] as number) ?? null,
						param8: (info?.['param8'] as string) ?? null,
						param9: (info?.['param9'] as number) ?? null,
						param10: (info?.['param10'] as number) ?? null,
						param11: (info?.['param11'] as boolean) ?? null,
						param14: (info?.['param14'] as boolean) ?? null,
						param30: Array.isArray(info?.['param30'])
							? (info?.['param30'] as number[])
							: null,
						site: (info?.['site'] as string) ?? null,
						automodelId: Array.isArray(info?.['automodel_id'])
							? (info?.['automodel_id'] as number[])
							: null,
					};
				},
				formToUpdateInput: (form: ClientFormData): ClientPatchInput => {
					if (!form.id) {
						throw new Error('ID клиента обязателен для обновления');
					}
					// Собираем param1-param10 обратно в info JSON объект
					const info: Record<string, string | number | boolean | number[] | null> = {};
					// Параметры
					if (form.param1 !== null && form.param1 !== undefined)
						info['specialization_id'] = form.param1; // В старом проекте это specialization_id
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
					if (form.param11 !== null && form.param11 !== undefined)
						info['param11'] = form.param11;
					if (form.param14 !== null && form.param14 !== undefined)
						info['param14'] = form.param14;
					if (form.param30 !== null && form.param30 !== undefined)
						info['param30'] = form.param30;
					if (form.site !== null && form.site !== undefined) info['site'] = form.site;
					if (form.automodelId !== null && form.automodelId !== undefined)
						info['automodel_id'] = form.automodelId; // В старом проекте это automodel_id
					return {
						id: form.id,
						potential: form.potential ?? undefined,
						departmentId: form.departmentId ?? undefined,
						responsibleId: form.responsibleId ?? undefined,
						typeServiceIds:
							form.typeServiceIds && form.typeServiceIds.length > 0
								? form.typeServiceIds
								: undefined,
						statusId: form.statusId ?? undefined,
						statusBrakComment: form.statusBrakComment ?? undefined,
						completless: form.completless ?? undefined,
						description: form.description ?? undefined,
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
					typeServiceIds: [],
					statusId: null,
					statusBrakComment: null,
					completless: null,
					description: null,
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
					param11: null,
					param14: null,
					param30: null,
					site: null,
					automodelId: null,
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

					// Инициализируем состояние полей на основе загруженных данных
					if (this.formBase?.form && this.formBase.config) {
						const statusId = formData.statusId;
						const typeServiceIds = formData.typeServiceIds || [];

						// Получаем FieldStateService из FormBaseComponent через публичный метод
						const fieldStateService = this.formBase.getFieldStateService();

						// Создаем FieldController для управления полями
						const controller = new FieldController<ClientFormData>(
							this.formBase.form,
							this.formBase.config.formConfig,
							fieldStateService,
						);

						// Инициализируем состояние поля "Причина бракования" на основе загруженного статуса
						if (statusId === 2) {
							// Статус "Забракованный" - показываем поле и делаем обязательным
							controller.show('statusBrakComment');
							controller.setRequired('statusBrakComment', true);
						} else {
							// Другой статус - скрываем поле и делаем необязательным
							controller.hide('statusBrakComment');
							controller.setRequired('statusBrakComment', false);
						}

						// Инициализируем состояние полей для СТО на основе загруженного типа сервиса
						this.updateFieldsVisibilityByTypeService(
							controller,
							typeServiceIds,
							formData,
						);
					}
				},
			},
		};
	}
}
