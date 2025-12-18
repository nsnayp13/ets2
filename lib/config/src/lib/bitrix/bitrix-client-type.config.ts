/**
 * Поле сделки в Bitrix24: "Тип клиента"
 */
export const BITRIX_DEAL_CLIENT_TYPE_UF_FIELD = 'UF_CRM_1766044137527' as const;

/**
 * В БД несколько типов могут быть назначены одному клиенту.
 * Для отправки в Bitrix выбираем ровно один по приоритету.
 *
 * Приоритет (если найден первый — берём его):
 * - Transporter (СТО агрегатная мастерская) -> 476
 * - STO (СТО общего назначения) -> 478
 * - Shop (Магазин / Перекуп) -> 480
 * - Autopark (Автопарк) -> 482
 * - SpecialTech (Спецтехника) -> 510 (самый последний)
 */
const CLIENT_TYPE_PRIORITY: ReadonlyArray<{
	typeServiceId: number;
	bitrixValue: number;
}> = [
	{ typeServiceId: 4, bitrixValue: 476 },
	{ typeServiceId: 3, bitrixValue: 478 },
	{ typeServiceId: 1, bitrixValue: 480 },
	{ typeServiceId: 12, bitrixValue: 482 },
	{ typeServiceId: 10, bitrixValue: 510 },
];

export function getBitrixClientTypeValueFromTypeServiceIds(
	typeServiceIds: ReadonlySet<number>,
): number | null {
	for (const { typeServiceId, bitrixValue } of CLIENT_TYPE_PRIORITY) {
		if (typeServiceIds.has(typeServiceId)) return bitrixValue;
	}
	return null;
}
