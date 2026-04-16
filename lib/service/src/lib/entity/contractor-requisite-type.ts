import { ContractorTypeEntity } from './contractor-type.entity';

/**
 * Идентификатор типа «Частное лицо» в `cstmr.requisite_type`.
 * Согласовано с `ContractorService` (typeTitleMap) и выборками вроде `requisite_type_id <> 3`.
 * «Частный предприниматель» (id 2) и «Юридическое лицо» (id 1) сюда не входят.
 */
export const REQUISITE_TYPE_PRIVATE_INDIVIDUAL_ID = 3;

const PRIVATE_INDIVIDUAL_TITLE_NORMALIZED = 'частное лицо';

/**
 * Тип контрагента из 1С — физлицо (частное лицо), без ИП и юрлица.
 */
export function isRequisitePrivateIndividual(
	type: Pick<ContractorTypeEntity, 'id' | 'title'> | undefined | null,
): boolean {
	if (!type) {
		return false;
	}
	if (type.id === REQUISITE_TYPE_PRIVATE_INDIVIDUAL_ID) {
		return true;
	}
	const t = type.title?.trim().toLowerCase();
	return t === PRIVATE_INDIVIDUAL_TITLE_NORMALIZED;
}
