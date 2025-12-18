/**
 * Поле сделки в Bitrix24: "Подразделение" (список)
 */
export const BITRIX_DEAL_DEPARTMENT_UF_FIELD = 'UF_CRM_1766050478446' as const;

export type BitrixDepartmentOption = Readonly<{
	NAME: string;
	VALUE: number;
}>;

export const BITRIX_DEAL_DEPARTMENT_OPTIONS: ReadonlyArray<BitrixDepartmentOption> = [
	{ NAME: 'Москва', VALUE: 484 },
	{ NAME: 'Санкт-Петербург', VALUE: 486 },
	{ NAME: 'Екатеринбург', VALUE: 488 },
	{ NAME: 'Красноярск', VALUE: 490 },
	{ NAME: 'Краснодар', VALUE: 492 },
	{ NAME: 'Набережные Челны', VALUE: 494 },
	{ NAME: 'Нижний Новгород', VALUE: 496 },
	{ NAME: 'Новосибирск', VALUE: 498 },
	{ NAME: 'Новокузнецк', VALUE: 500 },
	{ NAME: 'Хабаровск', VALUE: 502 },
	{ NAME: 'Самара', VALUE: 504 },
	{ NAME: 'Челябинск', VALUE: 506 },
	{ NAME: 'Ростов-на-Дону', VALUE: 508 },
	{ NAME: 'Казань', VALUE: 512 },
];

const normalize = (s: string): string => s.trim().toLowerCase();

/**
 * Пытается сопоставить title подразделения (из нашей БД) со значением списка Bitrix.
 * Возвращает VALUE либо null, если однозначно определить нельзя.
 */
export function getBitrixDepartmentValueByTitle(title: string | null | undefined): number | null {
	if (!title) return null;
	const t = normalize(title);

	// Сначала пробуем точное совпадение
	for (const { NAME, VALUE } of BITRIX_DEAL_DEPARTMENT_OPTIONS) {
		if (normalize(NAME) === t) return VALUE;
	}

	// Затем — “вхождение”, чтобы пережить форматы типа "Москва (склад)" / "СПБ - ..."
	for (const { NAME, VALUE } of BITRIX_DEAL_DEPARTMENT_OPTIONS) {
		const n = normalize(NAME);
		if (t.includes(n)) return VALUE;
	}

	return null;
}
