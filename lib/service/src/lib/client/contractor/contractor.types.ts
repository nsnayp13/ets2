import { IDNumber } from '../../base-types';

/**
 * Contractor Types - Типы для работы с контрагентами
 *
 * @description Типы без GraphQL декораторов для использования в Service и Repository
 */

export type ContractorID = IDNumber;

/**
 * Базовый тип для полей контрагента
 * Используется для композиции в Create и Update типах
 */
type ContractorFieldsType = {
	title?: string | null;
	typeId?: number;
	inn?: string | null;
	kpp?: string | null;
	uid1c?: string | null;
	firstName?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	fullName?: string | null;
	address?: string | null;
};

/**
 * Тип для полей контрагента (с id)
 */
export type ContractorFields = {
	id: ContractorID;
	title?: string | null;
	typeId?: number;
	inn?: string | null;
	kpp?: string | null;
	uid1c?: string | null;
	firstName?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	fullName?: string | null;
	address?: string | null;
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
