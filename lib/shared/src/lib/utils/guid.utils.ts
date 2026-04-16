/**
 * Утилиты для работы с GUID и refKey (формат 1С)
 *
 * GUID формат: a4b5ae0f-7a26-11ef-945a-00155d0a0c11 (с дефисами)
 * refKey формат: 945a00155d0a0c1111ef7a26a4b5ae0f (без дефисов, с перестановкой частей)
 *
 * Формат GUID: 8-4-4-4-12 (Часть1-Часть2-Часть3-Часть4-Часть5)
 * Формат refKey для ссылок 1С: Часть4 + Часть5 + Часть3 + Часть2 + Часть1
 */

/**
 * Преобразует GUID в refKey (формат для ссылок 1С с перестановкой частей)
 * @param guid - GUID в формате с дефисами (например: "a4b5ae0f-7a26-11ef-945a-00155d0a0c11")
 * @returns refKey в формате без дефисов с перестановкой частей (например: "945a00155d0a0c1111ef7a26a4b5ae0f")
 */
export function guidToRefKey(guid: string | null | undefined): string | null {
	if (!guid || typeof guid !== 'string') {
		return null;
	}

	const guidWithoutDashes = guid.toLowerCase().replace(/-/g, '');

	if (guidWithoutDashes.length !== 32) {
		return null;
	}

	const часть1 = guidWithoutDashes.substring(0, 8);
	const часть2 = guidWithoutDashes.substring(8, 12);
	const часть3 = guidWithoutDashes.substring(12, 16);
	const часть4 = guidWithoutDashes.substring(16, 20);
	const часть5 = guidWithoutDashes.substring(20, 32);

	return часть4 + часть5 + часть3 + часть2 + часть1;
}

/**
 * Преобразует refKey в GUID (обратная перестановка частей)
 * @param refKey - refKey в формате без дефисов с перестановкой частей (например: "945a00155d0a0c1111ef7a26a4b5ae0f")
 * @returns GUID в формате с дефисами (например: "a4b5ae0f-7a26-11ef-945a-00155d0a0c11")
 */
export function refKeyToGuid(refKey: string | null | undefined): string | null {
	if (!refKey || typeof refKey !== 'string') {
		return null;
	}

	if (refKey.length !== 32) {
		return null;
	}

	const часть4 = refKey.substring(0, 4);
	const часть5 = refKey.substring(4, 16);
	const часть3 = refKey.substring(16, 20);
	const часть2 = refKey.substring(20, 24);
	const часть1 = refKey.substring(24, 32);

	return `${часть1}-${часть2}-${часть3}-${часть4}-${часть5}`;
}

/**
 * Универсальная функция преобразования GUID ↔ refKey
 * Автоматически определяет формат по наличию дефисов и преобразует в противоположный
 *
 * @param value - GUID (с дефисами) или refKey (без дефисов)
 * @returns преобразованное значение:
 *   - Если передали GUID (с дефисами) → возвращает refKey (без дефисов, с перестановкой)
 *   - Если передали refKey (без дефисов) → возвращает GUID (с дефисами, с обратной перестановкой)
 */
export function convertGuidFormat(value: string | null | undefined): string | null {
	if (!value || typeof value !== 'string') {
		return null;
	}

	const trimmedValue = value.trim();
	if (trimmedValue.length === 0) {
		return null;
	}

	if (trimmedValue.includes('-')) {
		return guidToRefKey(trimmedValue);
	}

	return refKeyToGuid(trimmedValue);
}

/** Как в форме прайс-листа (`product-price-form`): база тонкого клиента 1С КА без завершающего `/`. */
export const DEFAULT_ONEC_KA_WWW_BASE = 'http://10.0.20.167/ka_www';

/** Метаданные документа «Реализация товаров и услуг» в КА (OData `Document_РеализацияТоваровУслуг`). */
const KA_METADATA_PATH_REALIZATION_DOC = 'Документ.РеализацияТоваровУслуг';

/**
 * Ссылка «открыть в КА» на документ реализации по Ref_Key (GUID / onecId в БД).
 * Формат `ref=` как у прайс-листа: {@link convertGuidFormat}.
 */
export function buildOnecKaRealizationDocumentUrl(
	onecGuid: string | null | undefined,
	baseUrl: string = DEFAULT_ONEC_KA_WWW_BASE,
): string | null {
	const trimmed = onecGuid?.trim();
	if (!trimmed) {
		return null;
	}
	const ref = convertGuidFormat(trimmed) ?? trimmed;
	const base = baseUrl.replace(/\/$/, '');
	return `${base}/#e1cib/data/${KA_METADATA_PATH_REALIZATION_DOC}?ref=${ref}`;
}
