/**
 * Тип для данных создания компании через wizard
 *
 * @description Используется как в GraphQL Input, так и в Service слое
 */
export type CompanyWizardData = {
	// Шаг 1: Контакты
	/** Если задан — используем существующий account и НЕ создаём новый */
	accountId?: number | null;
	email?: string | null;
	phone?: string | null;
	contactName?: string | null;
	sourceId?: number | null;
	openSite?: boolean | null; // Открыть сайт (чекбокс, по умолчанию true)

	// Шаг 2: Тип клиента
	clientType?: string | null;
	typeServiceIds?: number[] | null;

	// Шаг 3: Данные клиента
	contractorFirstName?: string | null;
	contractorLastName?: string | null;
	selectedContractor?: {
		id?: number | null;
		title?: string | null;
		inn?: string | null;
		kpp?: string | null;
		fullName?: string | null;
		address?: string | null;
		typeId?: number | null;
	} | null;

	// Шаг 4: Ответственный и отделы
	responsibleId?: number | null;
	departmentId?: number | null;
	companyName: string; // Название компании (обязательное поле)
};
