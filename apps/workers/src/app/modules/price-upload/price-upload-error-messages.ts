/**
 * Сообщения об ошибках загрузки прайс-листов (на русском).
 * Используются в price_list_upload.errorMessage и в Job log.
 */
export const PriceUploadErrors = {
	uploadNotFound: (id: number) => `Запись загрузки не найдена: id=${id}`,
	noPricelist: (uploadId: number) => `Прайс-лист не привязан к загрузке id=${uploadId}`,
	noFilePath: (uploadId: number) => `Путь к файлу не указан для загрузки id=${uploadId}`,
	csvPreviewFailed: (reason: string) => `Не удалось создать превью CSV: ${reason}`,
	fileReadFailed: (reason: string) => `Не удалось прочитать файл: ${reason}`,
	chatGptFailed: (reason: string) => `Ошибка ChatGPT при определении колонок: ${reason}`,
	methodLowMatch: (methodName: string, matchPct: number, valid: number, matched: number) =>
		`Метод "${methodName}": сопоставлено ${matched} из ${valid} строк (${matchPct}%, требуется ≥50%)`,
	allMethodsFailed: (bestMethod: string, bestPct: number, valid: number, matched: number) =>
		valid === 0
			? `Ни один метод не дал валидных строк (qty>0, price>0) или не был применим. См. логи выше — почему автомаппинг/заголовки/ChatGPT не сработали.`
			: `Все способы определения колонок дали менее 50% совпадений. Лучший результат: ${bestPct}% (${bestMethod}). Валидных строк: ${valid}, сопоставлено: ${matched}`,
	noValidRows: () =>
		`Нет валидных строк после фильтрации (qty>0, price>0). Проверьте маппинг колонок или структуру файла.`,
	previousUploadDeviation: (
		previousUploadId: number,
		overlapCount: number,
		previousQty: number,
		currentQty: number,
		qtyDiffPct: number,
		previousPrice: number,
		currentPrice: number,
		priceDiffPct: number,
	) =>
		`Загрузка отклонена по сравнению с предыдущей успешной загрузкой #${previousUploadId}. Только пересекающиеся товары: ${overlapCount}. Сумма количеств: было ${previousQty}, стало ${currentQty}, отклонение ${qtyDiffPct}%. Сумма оригинальных цен из файла без наценки (не price_with_markup, не qty×price): было ${previousPrice}, стало ${currentPrice}, отклонение ${priceDiffPct}%. Допустимо не более 30% отдельно по количеству и по сумме цен.`,
	saveFailed: (reason: string) => `Ошибка сохранения: ${reason}`,
	processingFailed: (reason: string) => `Ошибка обработки: ${reason}`,
} as const;

export type ColumnDetectionMethod = 'автомаппинг' | 'заголовки' | 'ChatGPT';
