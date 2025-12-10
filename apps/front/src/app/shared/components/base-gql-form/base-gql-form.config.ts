import { DocumentNode } from '@apollo/client';
import { TypedFormConfig } from '../form-base/form-builder.interface';
import { FormSubmitData } from '../form-base/form-base.component';

/**
 * Конфигурация для базового GQL формы
 * Содержит GQL запросы, мапперы и метаданные
 */
export interface GqlFormConfig<
	TFormData extends { id?: number | null },
	TBackendResponse,
	TCreateInput = never,
	TUpdateInput = never,
> {
	// Конфигурация полей формы
	formConfig: TypedFormConfig<TFormData>;

	// GQL запросы
	gql: {
		get?: DocumentNode; // Query для получения одной сущности
		create?: DocumentNode; // Mutation для создания
		update?: DocumentNode; // Mutation для обновления
	};

	// Мапперы
	mapper: {
		// Backend Response -> FormData
		backendToForm: (backend: TBackendResponse) => TFormData;

		// FormData -> Create Input (для мутации создания)
		formToCreateInput?: (form: TFormData) => TCreateInput;

		// FormData -> Update Input (для мутации обновления)
		formToUpdateInput: (form: TFormData) => TUpdateInput;

		// Извлечение данных из GraphQL ответа
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		extractGetResponse: (response: any) => TBackendResponse;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		extractCreateResponse?: (response: any) => TBackendResponse;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		extractUpdateResponse: (response: any) => TBackendResponse;
	};

	// Метаданные
	meta: {
		entityName: string; // "аккаунт" | "пользователь"
		loadingMessage: string; // "Загрузка данных аккаунта..."
		canCreate?: boolean; // Поддерживается ли создание (по умолчанию true)
		emptyFormData: () => TFormData; // Функция для создания пустой формы
	};

	// Опциональные хуки
	hooks?: {
		onAfterLoad?: (data: TFormData) => void;
		onBeforeSubmit?: (data: FormSubmitData<TFormData>) => TFormData | null; // null = отменить submit
		onAfterCreate?: (data: TFormData) => void;
		onAfterUpdate?: (data: TFormData) => void;
	};
}
