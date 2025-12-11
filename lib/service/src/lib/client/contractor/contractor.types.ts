/**
 * Contractor Types - Типы для работы с контрагентами
 *
 * @description Типы без GraphQL декораторов для использования в Service и Repository
 */

/**
 * Базовый тип для полей контрагента
 * Используется для композиции в Create и Update типах
 */
type ContractorFieldsType = {
	title?: string | null;
	typeId?: number;
	inn?: string | null;
	kpp?: string | null;
	code1c?: string;
	uid1c?: string | null;
	firstName?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	fullName?: string | null;
};

/**
 * Тип для создания контрагента - все поля опциональны
 */
export type ContractorCreateType = ContractorFieldsType;

/**
 * Тип для обновления контрагента - наследует все поля + обязательный id
 */
export type ContractorUpdateType = ContractorFieldsType & {
	id: number;
};
