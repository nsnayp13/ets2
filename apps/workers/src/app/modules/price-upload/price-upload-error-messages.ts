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
		previousValidRows: number,
		currentValidRows: number,
		rowsDiffPct: number,
	) => {
		const rowsPart = `Валидных строк (после матчинга с каталогом): было ${previousValidRows}, стало ${currentValidRows}, отклонение ${rowsDiffPct}%.`;
		const overlapPart =
			overlapCount > 0
				? `По пересечению товаров (${overlapCount} поз.): сумма количеств: было ${previousQty}, стало ${currentQty}, отклонение ${qtyDiffPct}%; сумма оригинальных цен из файла без наценки (не price_with_markup, не qty×price): было ${previousPrice}, стало ${currentPrice}, отклонение ${priceDiffPct}%.`
				: 'Пересечения по товарам с прошлой загрузкой нет — проверка сумм количеств и цен по пересечению не выполнялась.';
		return `Загрузка отклонена по сравнению с предыдущей успешной загрузкой #${previousUploadId}. ${rowsPart} ${overlapPart} Допустимо не более 30% по числу валидных строк и, при пересечении товаров с прошлой загрузкой, отдельно по сумме количеств и по сумме цен.`;
	},
	saveFailed: (reason: string) => `Ошибка сохранения: ${reason}`,
	processingFailed: (reason: string) => `Ошибка обработки: ${reason}`,
} as const;

export type ColumnDetectionMethod = 'автомаппинг' | 'заголовки' | 'ChatGPT';
