import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, CreateRequestContext, QueryOrder } from '@mikro-orm/core';
import { basename as pathBasename } from 'path';

import { PriceListUploadStatus, PriceListUploadEntity, parseQuantity } from '@ets/service';
import { CoreConfig } from '@ets/config';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService, ColumnIndexes } from './chatgpt-column-detector.service';
import { PriceUploadErrors, type ColumnDetectionMethod } from './price-upload-error-messages';

/**
 * Валидация dry-run (единая для автомаппинга, заголовков, ChatGPT):
 * - Валидная строка = товар найден в БД + qty>0 + price>0. Этот же набор идёт в БД.
 * - Кандидаты = строки с qty>0, price>0 (все поля заполнены)
 * - Метод успешен, если валидных (найдено товаров) / кандидатов >= 50%
 */
const MATCH_RATE_THRESHOLD = 0.5;

/** Чтобы не держать гигантский JSON и один долгий INSERT; между батчами event loop отдаёт BullMQ продлить lock. */
const PRICE_UPLOAD_INSERT_BATCH_SIZE = 8000;

export interface FileProcessingResult {
	success: boolean;
	message: string;
	originalRows: number;
	jsonRows: number;
	matchedRows: number;
	chatgptPrompt?: string | null;
	columnIndexes?: {
		article: number;
		brand: number;
		name: number;
		qty: number;
		price: number;
	} | null;
}

export interface FileProcessingOptions {
	uploadId: number;
	uploadEntity?: PriceListUploadEntity;
	filePath: string;
	logFn?: (msg: string) => Promise<void>;
	usePreviousUploadValidation?: boolean;
}

interface MappedRow {
	brand_code: string;
	oem_code: string;
	qty: number;
	price: number;
	name: string;
}

interface PreviousUploadComparisonResult {
	isValid: boolean;
	message?: string;
}

@Injectable()
export class FileProcessingService {
	private readonly logger = new Logger(FileProcessingService.name);

	constructor(
		private readonly nasFilePreviewService: NasFilePreviewService,
		private readonly chatGptColumnDetectorService: ChatGptColumnDetectorService,
		private readonly em: EntityManager,
		private readonly coreConfig: CoreConfig,
	) {}

	private async log(options: FileProcessingOptions, msg: string): Promise<void> {
		if (options.logFn) {
			await options.logFn(msg);
		}
		this.logger.log(msg);
	}

	private normalizeBrand(value: unknown): string {
		return String(value ?? '')
			.trim()
			.toUpperCase();
	}

	private normalizeOem(value: unknown): string {
		return String(value ?? '')
			.toUpperCase()
			.replace(/[^0-9A-ZА-ЯЁ]/g, '');
	}

	private validateFormulaSafety(formula: string): boolean {
		const safePattern = /^[price0-9\s<>=&*.()]+$/i;
		if (!safePattern.test(formula)) return false;
		const dangerousKeywords =
			/\b(DROP|DELETE|UPDATE|INSERT|CREATE|ALTER|EXEC|EXECUTE|TRUNCATE|;|--)\b/i;
		return !dangerousKeywords.test(formula);
	}

	private parsePriceFormula(formula: string): { condition: string; multiplier: number } | null {
		try {
			const cleanFormula = formula.trim();
			if (!this.validateFormulaSafety(cleanFormula)) return null;
			const lastAndIndex = cleanFormula.lastIndexOf('&&');
			if (lastAndIndex === -1) return null;
			const condition = cleanFormula.substring(0, lastAndIndex).trim();
			const multiplierExpression = cleanFormula.substring(lastAndIndex + 2).trim();
			const multiplyIndex = multiplierExpression.lastIndexOf('*');
			if (multiplyIndex === -1) return null;
			const multiplier = parseFloat(multiplierExpression.substring(multiplyIndex + 1));
			if (isNaN(multiplier) || multiplier <= 0) return null;
			return { condition, multiplier };
		} catch {
			return null;
		}
	}

	private toNumber(val: unknown): number {
		const s = String(val ?? '0')
			.replace(/[\s\u00A0]/g, '')
			.replace(/,(\d{3})/g, '$1')
			.replace(',', '.');
		const n = Number(s);
		return Number.isFinite(n) ? n : 0;
	}

	/** Dry-run: сколько строк из mapped найдутся в prdt.product (без INSERT) */
	private async dryRunMatchCount(mapped: MappedRow[]): Promise<number> {
		if (mapped.length === 0) return 0;
		const countSql = `
			WITH payload AS (
				SELECT t.brand_code, t.oem_code, t.qty, t.price, t.name
				FROM json_to_recordset(?::json) AS t(
					brand_code text, oem_code text, qty numeric, price numeric, name text
				)
			),
			batch AS (
				SELECT row_number() OVER () as idx, brand_code, oem_code, qty, price, name
				FROM payload
			)
			SELECT COUNT(DISTINCT b.idx)::int as cnt
			FROM batch b
			LEFT JOIN prdt.brand br ON upper(trim(br.code)) = upper(trim(b.brand_code))
			LEFT JOIN prdt.brand brm ON brm.id = coalesce(br.main_id, br.id)
			LEFT JOIN prdt.product p ON (p.brand_id = brm.id OR p.brand_id = br.id)
				AND regexp_replace(upper(p.oem), '[^0-9A-ZА-ЯЁ]', '', 'g') = b.oem_code
			WHERE p.id IS NOT NULL
		`;
		let total = 0;
		for (let offset = 0; offset < mapped.length; offset += PRICE_UPLOAD_INSERT_BATCH_SIZE) {
			const chunk = mapped.slice(offset, offset + PRICE_UPLOAD_INSERT_BATCH_SIZE);
			const result = (await this.em
				.getConnection()
				.execute(countSql, [JSON.stringify(chunk)])) as { cnt: number }[];
			total += result[0]?.cnt ?? 0;
		}
		return total;
	}

	private calculatePercentDiff(previous: number, current: number): number {
		if (previous === current) return 0;
		if (previous === 0) return current === 0 ? 0 : 100;
		return Number(((Math.abs(current - previous) / previous) * 100).toFixed(2));
	}

	/** Числа из PostgreSQL (numeric/int8) часто приходят строкой — парсим без потери для целых итогов. */
	private parsePgNumeric(value: unknown): number {
		if (value == null) return 0;
		if (typeof value === 'number' && Number.isFinite(value)) return value;
		if (typeof value === 'bigint') {
			const n = Number(value);
			return Number.isFinite(n) ? n : 0;
		}
		const s = String(value).replace(/\s/g, '').replace(',', '.');
		const n = Number(s);
		return Number.isFinite(n) ? n : 0;
	}

	private async findPreviousSuccessfulUpload(
		priceListId: number,
		currentUploadId: number,
		currentUploadDate: Date | null | undefined,
	): Promise<{ id: number } | null> {
		const effectiveDate = currentUploadDate ?? new Date();

		const previousUpload = await this.em.findOne(
			PriceListUploadEntity,
			{
				pricelist: priceListId,
				status: PriceListUploadStatus.SUCCESS,
				$or: [
					{
						dateCreate: {
							$lt: effectiveDate,
						},
					},
					{
						dateCreate: effectiveDate,
						id: {
							$lt: currentUploadId,
						},
					},
				],
			},
			{
				fields: ['id'],
				orderBy: {
					dateCreate: QueryOrder.DESC,
					id: QueryOrder.DESC,
				},
			},
		);

		return previousUpload ? { id: previousUpload.id } : null;
	}

	/**
	 * Анти-аномалия: сравнение только по товарам, есть в текущем матчинге и в прошлой успешной загрузке.
	 * Текущая сторона считается тем же SQL, что и INSERT (json mapped → join к product → DISTINCT ON idx),
	 * без повторной сериализации product_id из ответа драйвера (избегаем рассинхрона с фактической вставкой).
	 * Независимые метрики (порог 30% на каждую):
	 * - число валидных строк: count строк текущего матчинга (как пойдёт в БД) vs count строк в предыдущей загрузке (plup);
	 * - количество: сумма qty по пересечению товаров;
	 * - цены: только оригинал из файла — колонка `price` (и в payload, и в plup.price), без наценки (`price_with_markup`).
	 *   sum(price) по строкам товара, затем сумма по пересечению — не стоимость запаса, не qty×price.
	 */
	private async validateAgainstPreviousUpload(
		options: FileProcessingOptions,
		uploadEntity: PriceListUploadEntity,
		mapped: MappedRow[],
	): Promise<PreviousUploadComparisonResult> {
		const priceListId = uploadEntity.pricelist?.id;
		if (!priceListId || mapped.length === 0) {
			return { isValid: true };
		}

		const previousUpload = await this.findPreviousSuccessfulUpload(
			priceListId,
			uploadEntity.id,
			uploadEntity.dateCreate,
		);
		if (!previousUpload) {
			await this.log(
				options,
				'[ЭТАП 5] Предыдущая успешная загрузка не найдена - сравнение по истории пропускаем',
			);
			return { isValid: true };
		}

		// Текущие строки — тот же граф, что в doInsert (json mapped → join → DISTINCT ON idx), затем агрегация по product_id.
		const comparisonSql = `
			WITH payload AS (
				SELECT t.brand_code, t.oem_code, t.qty, t.price, t.name
				FROM json_to_recordset(?::json) AS t(
					brand_code text, oem_code text, qty numeric, price numeric, name text
				)
			),
			batch AS (
				SELECT row_number() OVER () AS idx, brand_code, oem_code, qty, price, name
				FROM payload
			),
			current_lines AS (
				SELECT DISTINCT ON (b.idx)
					p.id AS product_id,
					coalesce(floor(b.qty), 0)::bigint AS qty,
					coalesce(b.price, 0::numeric) AS price
				FROM batch b
				LEFT JOIN prdt.brand br ON upper(trim(br.code)) = upper(trim(b.brand_code))
				LEFT JOIN prdt.brand brm ON brm.id = coalesce(br.main_id, br.id)
				LEFT JOIN prdt.product p ON (p.brand_id = brm.id OR p.brand_id = br.id)
					AND regexp_replace(upper(p.oem), '[^0-9A-ZА-ЯЁ]', '', 'g') = b.oem_code
				WHERE p.id IS NOT NULL
					AND coalesce(floor(b.qty), 0) > 0
					AND coalesce(b.price, 0::numeric) > 0
				ORDER BY b.idx, p.id
			),
			current_agg AS (
				SELECT
					product_id,
					sum(qty) AS qty_sum,
					sum(price) AS price_sum
				FROM current_lines
				GROUP BY product_id
			),
			previous_agg AS (
				SELECT
					plup.product_id,
					sum(plup.qty) AS qty_sum,
					sum(plup.price) AS price_sum
				FROM public.price_list_upload_product plup
				WHERE plup.price_list_upload_id = ?
				GROUP BY plup.product_id
			),
			intersection AS (
				SELECT
					c.product_id,
					c.qty_sum AS current_qty,
					c.price_sum AS current_price,
					p.qty_sum AS previous_qty,
					p.price_sum AS previous_price
				FROM current_agg c
				INNER JOIN previous_agg p ON p.product_id = c.product_id
			),
			intersection_totals AS (
				SELECT
					count(*)::int AS overlap_count,
					coalesce(sum(previous_qty), 0)::numeric AS previous_qty_total,
					coalesce(sum(current_qty), 0)::numeric AS current_qty_total,
					coalesce(sum(previous_price), 0)::numeric AS previous_price_total,
					coalesce(sum(current_price), 0)::numeric AS current_price_total
				FROM intersection
			)
			SELECT
				it.overlap_count,
				it.previous_qty_total,
				it.current_qty_total,
				it.previous_price_total,
				it.current_price_total,
				(SELECT count(*)::int FROM current_lines) AS current_valid_rows,
				(SELECT count(*)::int FROM public.price_list_upload_product plup_cnt WHERE plup_cnt.price_list_upload_id = ?) AS previous_valid_rows
			FROM intersection_totals it
		`;

		const [stats] = (await this.em.getConnection().execute(comparisonSql, [
			JSON.stringify(mapped),
			previousUpload.id,
			previousUpload.id,
		])) as Array<{
			overlap_count: number;
			previous_qty_total: number | string;
			current_qty_total: number | string;
			previous_price_total: number | string;
			current_price_total: number | string;
			current_valid_rows: number | string;
			previous_valid_rows: number | string;
		}>;

		const overlapCount = Math.round(this.parsePgNumeric(stats?.overlap_count));
		const previousValidRows = Math.round(this.parsePgNumeric(stats?.previous_valid_rows));
		const currentValidRows = Math.round(this.parsePgNumeric(stats?.current_valid_rows));
		const rowsDiffPct = this.calculatePercentDiff(previousValidRows, currentValidRows);

		if (overlapCount === 0) {
			await this.log(
				options,
				`[ЭТАП 5] Предыдущая успешная загрузка #${previousUpload.id} найдена, пересечений по товарам нет; валидных строк было ${previousValidRows}, в текущем файле после матчинга ${currentValidRows} (${rowsDiffPct}% откл.)`,
			);

			if (rowsDiffPct > 30) {
				return {
					isValid: false,
					message: PriceUploadErrors.previousUploadDeviation(
						previousUpload.id,
						overlapCount,
						0,
						0,
						0,
						0,
						0,
						0,
						previousValidRows,
						currentValidRows,
						rowsDiffPct,
					),
				};
			}

			return { isValid: true };
		}

		const previousQty = this.parsePgNumeric(stats.previous_qty_total);
		const currentQty = this.parsePgNumeric(stats.current_qty_total);
		const previousPrice = this.parsePgNumeric(stats.previous_price_total);
		const currentPrice = this.parsePgNumeric(stats.current_price_total);

		const qtyDiffPct = this.calculatePercentDiff(previousQty, currentQty);
		const priceDiffPct = this.calculatePercentDiff(previousPrice, currentPrice);

		await this.log(
			options,
			`[ЭТАП 5] Сравнение с предыдущей успешной загрузкой #${previousUpload.id}: валидных строк ${previousValidRows} -> ${currentValidRows} (${rowsDiffPct}%); пересечение товаров ${overlapCount}, сумма qty ${previousQty} -> ${currentQty} (${qtyDiffPct}%), сумма оригинальных цен без наценки (price, не qty×price) ${previousPrice} -> ${currentPrice} (${priceDiffPct}%)`,
		);

		if (rowsDiffPct > 30 || qtyDiffPct > 30 || priceDiffPct > 30) {
			return {
				isValid: false,
				message: PriceUploadErrors.previousUploadDeviation(
					previousUpload.id,
					overlapCount,
					previousQty,
					currentQty,
					qtyDiffPct,
					previousPrice,
					currentPrice,
					priceDiffPct,
					previousValidRows,
					currentValidRows,
					rowsDiffPct,
				),
			};
		}

		return { isValid: true };
	}

	@CreateRequestContext()
	async processFile(options: FileProcessingOptions): Promise<FileProcessingResult> {
		const { uploadId, uploadEntity: passedUploadEntity, filePath } = options;
		const usePreviousUploadValidation = options.usePreviousUploadValidation === true;
		const finalName = pathBasename(filePath);
		let uploadEntity: PriceListUploadEntity | null = passedUploadEntity ?? null;

		await this.log(
			options,
			`[ЭТАП 0] Начало обработки файла: ${finalName}, uploadId=${uploadId}`,
		);
		await this.log(
			options,
			`[ЭТАП 0] Контроль с предыдущей загрузкой: ${usePreviousUploadValidation ? 'включен' : 'выключен'}`,
		);

		try {
			if (passedUploadEntity) {
				uploadEntity = passedUploadEntity;
				await this.log(options, '[ЭТАП 0] Используется переданная запись upload');
			} else {
				uploadEntity = await this.em.findOneOrFail(
					PriceListUploadEntity,
					{ id: uploadId },
					{ populate: ['pricelist', 'user'] },
				);
				await this.log(
					options,
					`[ЭТАП 0] Загружена запись price_list_upload, pricelistId=${uploadEntity.pricelist?.id ?? 'н/д'}`,
				);
			}

			const priceListId = uploadEntity.pricelist?.id;

			if (!priceListId) {
				const msg = PriceUploadErrors.noPricelist(uploadId);
				await this.log(options, `[ОШИБКА] ${msg}`);
				throw new Error(msg);
			}

			// Phase 1: чтение файла (CSV, xlsx, xls) — без сохранения в CSV
			await this.log(options, '[ЭТАП 1] Чтение файла...');
			let rows: string[][];
			try {
				rows = await this.nasFilePreviewService.readAllRows(filePath);
			} catch (e) {
				const msg = PriceUploadErrors.fileReadFailed((e as Error).message);
				await this.log(options, `[ОШИБКА] ${msg}`);
				await this.failUpload(options, uploadEntity, msg);
				return this.failResult(msg);
			}

			const originalRowsCount = rows.length;
			await this.log(options, `[ЭТАП 1] Прочитано строк: ${originalRowsCount}`);

			const nonEmptyAll = rows.filter(
				r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''),
			);
			const dataRows = nonEmptyAll.length > 0 ? nonEmptyAll.slice(1) : [];
			const headerRow = nonEmptyAll.length > 0 ? nonEmptyAll[0] : [];
			const colCount = Math.max(...nonEmptyAll.slice(0, 100).map(r => (r ?? []).length), 0);

			const normalizeLabel = (s: string): string =>
				s
					.toLowerCase()
					.replace(/\u00a0/gi, ' ')
					.replace(/\s+/g, ' ')
					.replace(/\s*([.,;:])\s*$/g, '$1')
					.replace(/[.;:,]+$/g, '')
					.trim();

			const headerCells = headerRow.map((c, _i) =>
				normalizeLabel(String(c ?? '').replace(/^["'\s]+|["'\s]+$/g, '')),
			);
			const rowsForGpt = nonEmptyAll.slice(0, 50);
			const sampledCsvForGpt = this.nasFilePreviewService.rowsToDelimitedString(
				rowsForGpt,
				';',
			);
			await this.log(
				options,
				`[ЭТАП 2] Для ChatGPT: взято первых ${rowsForGpt.length} строк из ${nonEmptyAll.length}`,
			);

			// Первые 5 строк с индексами и значениями колонок в лог
			const first5 = nonEmptyAll.slice(0, 5);
			const maxCols = Math.max(colCount, ...first5.map(r => (r ?? []).length), 1);
			const linesLog = first5
				.map(
					(r, i) =>
						`  Строка ${i + 1}: ${(r ?? []).map((c, j) => `колонка_${j}=${JSON.stringify(String(c ?? '').trim())}`).join(', ')}`,
				)
				.join('\n');
			await this.log(
				options,
				`[ЭТАП 2] Первые 5 строк файла. Колонок: ${maxCols}. Индексы: колонка_0, колонка_1, ... колонка_${maxCols - 1}\n${linesLog}`,
			);

			const mapping = uploadEntity.pricelist?.uploadMapping;
			const hasValidMapping =
				mapping &&
				Array.isArray(mapping) &&
				mapping.length >= 5 &&
				mapping.every(
					(v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 1,
				);

			// Диагностика перед выбором метода маппинга
			const maxMappingCol =
				mapping &&
				Array.isArray(mapping) &&
				mapping.length >= 5 &&
				mapping.every((v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 1)
					? Math.max(
							mapping[0] as number,
							mapping[1] as number,
							mapping[2] as number,
							mapping[3] as number,
							mapping[4] as number,
						)
					: 0;
			const mappingReason = !mapping
				? 'uploadMapping в prdt.price отсутствует (null/undefined)'
				: !Array.isArray(mapping)
					? `uploadMapping не массив (тип: ${typeof mapping})`
					: mapping.length < 5
						? `uploadMapping.length=${mapping.length}, нужно >= 5`
						: !mapping.every(
									(v: unknown) =>
										typeof v === 'number' && Number.isFinite(v) && v >= 1,
							  )
							? `uploadMapping содержит некорректные значения: ${JSON.stringify(mapping)} (ожидаются 5 чисел >= 1)`
							: maxMappingCol > colCount
								? `uploadMapping ссылается на колонку ${maxMappingCol}, в файле колонок ${colCount} — маппинг устарел (колонки удалены?)`
								: 'OK';
			await this.log(
				options,
				`[ЭТАП 2] uploadMapping из БД: ${JSON.stringify(mapping ?? 'null')}, hasValidMapping=${hasValidMapping}, причина: ${mappingReason}`,
			);
			await this.log(
				options,
				`[ЭТАП 2] Заголовки: колонок=${headerCells.length}, названия=[${headerCells.join(' | ')}]`,
			);
			await this.log(
				options,
				`[ЭТАП 2] Строк данных (без заголовка): ${dataRows.length}, колонок в первой строке: ${dataRows[0]?.length ?? 0}`,
			);

			const headerAliases: Record<keyof ColumnIndexes, readonly string[]> = {
				article: [
					'артикул',
					'номенклатура.артикул',
					'номерпроизводителя',
					'каталожный номер',
					'номер по каталогу',
					'номер по бренду',
					'№ по каталогу',
					'код товара',
				],
				brand: ['бренд', 'производитель', 'номенклатура.производитель', 'изготовитель'],
				name: [
					'название',
					'наименование',
					'полное наименование',
					'описание',
					'номенклатура',
					'номенклатура.полное наименование',
				],
				qty: [
					'количество',
					'количество на складе',
					'кол-во',
					'кол.',
					'остаток',
					'т.остаток',
					'наличие',
					'остаток текстом',
					'наличие товара',
					'чистый остаток',
					'чистыйостаток',
				],
				price: [
					'стоимость',
					'цена',
					'рцена',
					'ваша цена, руб.',
					'ценаклиенту',
					'цена agr',
					'прод. цена с ндс, rub',
				],
			};

			const methods: {
				name: ColumnDetectionMethod;
				getIndexes: () => Promise<ColumnIndexes | null>;
			}[] = [
				{
					name: 'автомаппинг',
					getIndexes: async () => {
						if (!hasValidMapping || !mapping || mapping.length < 5) return null;
						const m = mapping;
						// uploadMapping в БД — 1-based номера колонок. Проверяем, что все колонки существуют в файле.
						const maxMappingCol = Math.max(
							m[0] as number,
							m[1] as number,
							m[2] as number,
							m[3] as number,
							m[4] as number,
						);
						if (maxMappingCol > colCount) return null;
						return {
							article: (m[0] as number) - 1,
							brand: (m[1] as number) - 1,
							name: (m[2] as number) - 1,
							price: (m[3] as number) - 1,
							qty: (m[4] as number) - 1,
						};
					},
				},
				{
					name: 'заголовки',
					getIndexes: async () => {
						if (headerCells.length < 5) return null;
						const headerMap = new Map<string, number>();
						for (let i = 0; i < headerCells.length; i += 1)
							headerMap.set(headerCells[i], i);
						const resolveIndex = (aliases: readonly string[]): number | undefined => {
							for (const a of aliases) {
								const key = normalizeLabel(a);
								if (headerMap.has(key)) return headerMap.get(key);
							}
							return undefined;
						};
						const articleIdx = resolveIndex(headerAliases.article);
						const brandIdx = resolveIndex(headerAliases.brand);
						const nameIdx = resolveIndex(headerAliases.name);
						const qtyIdx = resolveIndex(headerAliases.qty);
						const priceIdx = resolveIndex(headerAliases.price);
						if (
							articleIdx != null &&
							brandIdx != null &&
							nameIdx != null &&
							qtyIdx != null &&
							priceIdx != null
						) {
							return {
								article: articleIdx,
								brand: brandIdx,
								name: nameIdx,
								qty: qtyIdx,
								price: priceIdx,
							};
						}
						return null;
					},
				},
				{
					name: 'ChatGPT',
					getIndexes: async () => {
						await this.log(
							options,
							'[ЭТАП 2] ChatGPT: первый запрос — определить колонки (артикул, бренд, название, кол-во, цена) по 50 строкам. Предыдущих вариантов нет.',
						);
						const result =
							await this.chatGptColumnDetectorService.detectIndexes(sampledCsvForGpt);
						if (result.error || result.indexes == null) {
							await this.log(
								options,
								`[ОШИБКА] ChatGPT API: ${result.error ?? 'вернул null'} — метод не применим`,
							);
							return null;
						}
						await this.log(
							options,
							`[ЭТАП 2] ChatGPT ответ: индексы ${JSON.stringify(result.indexes)}${result.prompt ? `, промпт (первые 200 символов): ${result.prompt.slice(0, 200)}...` : ''}`,
						);
						return result.indexes;
					},
				},
			];

			let bestMatchRate = 0;
			let bestMethod: ColumnDetectionMethod = 'автомаппинг';
			let bestValid = 0;
			let bestMatched = 0;
			let chatgptAttempts = 0;

			for (const method of methods) {
				let indexes: ColumnIndexes | null = null;
				try {
					indexes = await method.getIndexes();
				} catch (e) {
					await this.failUpload(options, uploadEntity, (e as Error).message);
					return this.failResult((e as Error).message);
				}
				if (!indexes) {
					const skipReason =
						method.name === 'автомаппинг'
							? mappingReason
							: method.name === 'заголовки'
								? headerCells.length < 5
									? `ожидается минимум 5 колонок в заголовке, найдено ${headerCells.length}`
									: (() => {
											const headerMap = new Map<string, number>();
											for (let i = 0; i < headerCells.length; i += 1)
												headerMap.set(headerCells[i], i);
											const resolve = (aliases: readonly string[]) => {
												for (const a of aliases) {
													const key = normalizeLabel(a);
													if (headerMap.has(key))
														return headerMap.get(key);
												}
												return undefined;
											};
											const missing: string[] = [];
											if (resolve(headerAliases.article) == null)
												missing.push('артикул');
											if (resolve(headerAliases.brand) == null)
												missing.push('бренд');
											if (resolve(headerAliases.name) == null)
												missing.push('наименование');
											if (resolve(headerAliases.qty) == null)
												missing.push('количество');
											if (resolve(headerAliases.price) == null)
												missing.push('цена');
											return missing.length > 0
												? `не найдены заголовки: ${missing.join(', ')}`
												: 'внутренняя ошибка';
										})()
								: 'ChatGPT вернул null или пустой результат';
					await this.log(
						options,
						`[ЭТАП 2] Метод "${method.name}": не применим — ${skipReason}`,
					);
					continue;
				}

				const idxs = indexes;
				await this.log(
					options,
					`[ЭТАП 2] Метод "${method.name}": индексы колонок — article=${idxs.article}, brand=${idxs.brand}, name=${idxs.name}, price=${idxs.price}, qty=${idxs.qty}`,
				);
				if (method.name === 'ChatGPT') {
					const colNames: (keyof ColumnIndexes)[] = [
						'article',
						'brand',
						'name',
						'qty',
						'price',
					];
					const headersAtIdx = colNames.map(
						k => `[${k}] idx=${idxs[k]} заголовок="${headerCells[idxs[k]] ?? ''}"`,
					);
					await this.log(
						options,
						`[ЭТАП 2] ChatGPT вернул колонки по индексам: ${headersAtIdx.join(', ')}`,
					);
				}
				const maxColIndex = Math.max(
					idxs.article,
					idxs.brand,
					idxs.name,
					idxs.qty,
					idxs.price,
				);
				const rowsWithEnoughCols = dataRows.filter(r => r.length > maxColIndex);
				const rowsWithFewCols = dataRows.length - rowsWithEnoughCols.length;

				const nonEmptyRows = rowsWithEnoughCols.filter(r =>
					[idxs.article, idxs.brand, idxs.name, idxs.qty, idxs.price].every(
						i => String(r[i] ?? '').trim() !== '',
					),
				);

				const validRows = nonEmptyRows.filter(
					r => parseQuantity(String(r[idxs.qty])) > 0 && this.toNumber(r[idxs.price]) > 0,
				);

				if (validRows.length === 0) {
					let failReason: string;
					if (dataRows.length === 0) {
						failReason = 'нет строк данных в файле';
					} else if (rowsWithFewCols === dataRows.length) {
						const firstLen = dataRows[0]?.length ?? 0;
						failReason =
							`индексы колонок требуют минимум ${maxColIndex + 1} колонок, ` +
							`в файле все строки имеют ${firstLen} колонок (или меньше) — индексы выходят за границы`;
					} else if (nonEmptyRows.length === 0) {
						const emptyPrice = rowsWithEnoughCols.filter(
							r => String(r[idxs.price] ?? '').trim() === '',
						).length;
						const emptyQty = rowsWithEnoughCols.filter(
							r => String(r[idxs.qty] ?? '').trim() === '',
						).length;
						failReason =
							`есть ${rowsWithEnoughCols.length} строк с достаточным числом колонок, ` +
							`но у всех пусто в одной из колонок (article/brand/name/qty/price): ` +
							`пусто price — ${emptyPrice} стр., пусто qty — ${emptyQty} стр.`;
					} else {
						const withQtyGt0 = nonEmptyRows.filter(
							r => parseQuantity(String(r[idxs.qty])) > 0,
						).length;
						const withPriceGt0 = nonEmptyRows.filter(
							r => this.toNumber(r[idxs.price]) > 0,
						).length;
						failReason =
							`есть ${nonEmptyRows.length} непустых строк, но ни одна не прошла qty>0 и price>0: ` +
							`строк с qty>0 — ${withQtyGt0}, строк с price>0 — ${withPriceGt0}`;
					}
					const sampleRow = nonEmptyRows.length > 0 ? nonEmptyRows[0] : dataRows[0];
					const sampleCells =
						sampleRow && sampleRow.length > 0
							? ` | образец строки: колонок=${sampleRow.length}, [article]=${JSON.stringify(sampleRow[idxs.article] ?? '')}, [price]=${JSON.stringify(sampleRow[idxs.price] ?? '')}, [qty]=${JSON.stringify(sampleRow[idxs.qty] ?? '')}`
							: '';
					await this.log(
						options,
						`[ЭТАП 3] Метод "${method.name}": нет кандидатов (qty>0, price>0). Причина: ${failReason}.${sampleCells}`,
					);
					// Первые 5 строк (article, brand, name, qty, price) — даже при 0 валидных, чтобы видеть что получилось
					const rowsForPreview =
						nonEmptyRows.length > 0 ? nonEmptyRows : rowsWithEnoughCols;
					const first5Preview = rowsForPreview.slice(0, 5).map(r => ({
						article: String(r[idxs.article] ?? '').trim(),
						brand: String(r[idxs.brand] ?? '').trim(),
						name: String(r[idxs.name] ?? '').trim(),
						qty: parseQuantity(String(r[idxs.qty])),
						price: this.toNumber(r[idxs.price]),
					}));
					await this.log(
						options,
						`[ЭТАП 3] Метод "${method.name}": первые 5 строк по индексам (article, brand, name, qty, price): ${JSON.stringify(first5Preview)}`,
					);
					// ChatGPT: повтор при 0 валидных строк — попробовать другой маппинг
					if (
						method.name === 'ChatGPT' &&
						rowsWithEnoughCols.length > 0 &&
						nonEmptyRows.length > 0
					) {
						const previous: ColumnIndexes[] = [idxs];
						const maxRetries = 4;
						for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
							chatgptAttempts++;
							await this.log(
								options,
								`[ЭТАП 2] ChatGPT повтор (нет валидных строк) ${attempt}/${maxRetries}. Ранее неудачные варианты: [${previous.map(p => JSON.stringify(p)).join(', ')}]`,
							);
							try {
								const result =
									await this.chatGptColumnDetectorService.detectIndexes(
										sampledCsvForGpt,
										previous,
									);
								if (result.error || result.indexes == null) {
									await this.log(
										options,
										`[ОШИБКА] ChatGPT повтор (нет валидных): ${result.error ?? 'вернул null'} — пробуем следующий вызов`,
									);
									continue;
								}
								const nextIndexes = result.indexes;
								previous.push(nextIndexes);
								await this.log(
									options,
									`[ЭТАП 2] ChatGPT повтор ${attempt}: новый ответ — индексы ${JSON.stringify(nextIndexes)}`,
								);
								const nextIdxs = nextIndexes;
								const nextMaxColIndex = Math.max(
									nextIdxs.article,
									nextIdxs.brand,
									nextIdxs.name,
									nextIdxs.qty,
									nextIdxs.price,
								);
								const nextRowsWithEnoughCols = dataRows.filter(
									r => r.length > nextMaxColIndex,
								);
								const nextNonEmpty = nextRowsWithEnoughCols.filter(r =>
									[
										nextIdxs.article,
										nextIdxs.brand,
										nextIdxs.name,
										nextIdxs.qty,
										nextIdxs.price,
									].every(i => String(r[i] ?? '').trim() !== ''),
								);
								const nextValid = nextNonEmpty.filter(
									r =>
										parseQuantity(String(r[nextIdxs.qty])) > 0 &&
										this.toNumber(r[nextIdxs.price]) > 0,
								);
								const nextFirst5 = nextNonEmpty.slice(0, 5).map(r => ({
									article: String(r[nextIdxs.article] ?? '').trim(),
									brand: String(r[nextIdxs.brand] ?? '').trim(),
									name: String(r[nextIdxs.name] ?? '').trim(),
									qty: parseQuantity(String(r[nextIdxs.qty])),
									price: this.toNumber(r[nextIdxs.price]),
								}));
								await this.log(
									options,
									`[ЭТАП 3] ChatGPT повтор ${attempt}: индексы ${JSON.stringify(nextIndexes)}, первые 5: ${JSON.stringify(nextFirst5)}`,
								);
								if (nextValid.length > 0) {
									const nextMapped: MappedRow[] = nextValid.map(r => ({
										brand_code: this.normalizeBrand(
											String(r[nextIdxs.brand]).trim(),
										),
										oem_code: this.normalizeOem(
											String(r[nextIdxs.article]).trim(),
										),
										qty: parseQuantity(String(r[nextIdxs.qty])),
										price: this.toNumber(r[nextIdxs.price]),
										name: String(r[nextIdxs.name]).trim(),
									}));
									const retryMatched = await this.dryRunMatchCount(nextMapped);
									const retryRate = retryMatched / nextValid.length;
									const retryPct = Math.round(retryRate * 100);
									const retrySuccess = retryRate >= MATCH_RATE_THRESHOLD;
									await this.log(
										options,
										`[ЭТАП 4] Метод "ChatGPT" повтор ${attempt}: кандидатов = ${nextValid.length}, валидных (товар найден + qty>0 + price>0) = ${retryMatched}, доля = ${retryPct}%. Результат: ${retrySuccess ? 'УСПЕХ (≥50%)' : 'неудача'}`,
									);
									if (retrySuccess) {
										if (usePreviousUploadValidation) {
											const previousUploadValidation =
												await this.validateAgainstPreviousUpload(
													options,
													uploadEntity,
													nextMapped,
												);
											if (!previousUploadValidation.isValid) {
												const errorMessage =
													previousUploadValidation.message ??
													'Загрузка отклонена по сравнению с предыдущей успешной загрузкой';
												await this.log(options, `[ОШИБКА] ${errorMessage}`);
												await this.failUpload(
													options,
													uploadEntity,
													errorMessage,
												);
												return this.failResult(errorMessage, {
													originalRows: originalRowsCount,
													jsonRows: nextValid.length,
													matchedRows: retryMatched,
													columnIndexes: nextIdxs,
												});
											}
										}

										await this.log(
											options,
											`[ЭТАП 5] ChatGPT повтор ${attempt}: загружаем ${retryMatched} валидных строк (${retryPct}% от ${nextValid.length} кандидатов) в БД`,
										);
										const insertResult = await this.doInsert(
											options,
											uploadEntity,
											nextMapped,
											nextValid,
											originalRowsCount,
											nextIdxs,
											chatgptAttempts,
										);
										await this.log(
											options,
											`[УСПЕХ] Загружено ${insertResult.matchedRows} валидных строк (товар найден + qty>0 + price>0). Валидные строки = строки в БД.`,
										);
										return {
											success: true,
											message: 'Файл успешно обработан',
											originalRows: originalRowsCount,
											jsonRows: nextValid.length,
											matchedRows: insertResult.matchedRows,
											columnIndexes: nextIdxs,
										};
									}
								}
							} catch {
								// продолжаем со следующей попыткой
							}
						}
					}
					continue;
				}

				await this.log(
					options,
					`[ЭТАП 3] Кандидатов (qty>0, price>0, все поля заполнены): ${validRows.length}`,
				);

				const mapped: MappedRow[] = validRows.map(r => ({
					brand_code: this.normalizeBrand(String(r[idxs.brand]).trim()),
					oem_code: this.normalizeOem(String(r[idxs.article]).trim()),
					qty: parseQuantity(String(r[idxs.qty])),
					price: this.toNumber(r[idxs.price]),
					name: String(r[idxs.name]).trim(),
				}));

				const first5ForLog = mapped.slice(0, 5).map(m => ({
					article: m.oem_code,
					brand: m.brand_code,
					name: m.name,
					qty: m.qty,
					price: m.price,
				}));
				await this.log(
					options,
					`[ЭТАП 3] Метод "${method.name}": первые 5 строк (article, brand, name, qty, price): ${JSON.stringify(first5ForLog)}`,
				);

				const matchedCount = await this.dryRunMatchCount(mapped);
				const matchRate = validRows.length > 0 ? matchedCount / validRows.length : 0;
				const matchPct = Math.round(matchRate * 100);
				const success = matchRate >= MATCH_RATE_THRESHOLD;

				await this.log(
					options,
					`[ЭТАП 4] Метод "${method.name}": кандидатов (qty>0, price>0) = ${validRows.length}, валидных (товар найден + qty>0 + price>0) = ${matchedCount}, доля = ${matchPct}%. В БД попадут ${matchedCount} валидных строк. Результат: ${success ? 'УСПЕХ (≥50%)' : 'неудача (<50%)'}`,
				);

				if (matchRate > bestMatchRate) {
					bestMatchRate = matchRate;
					bestMethod = method.name;
					bestValid = validRows.length;
					bestMatched = matchedCount;
				}

				if (success) {
					if (usePreviousUploadValidation) {
						const previousUploadValidation = await this.validateAgainstPreviousUpload(
							options,
							uploadEntity,
							mapped,
						);
						if (!previousUploadValidation.isValid) {
							const errorMessage =
								previousUploadValidation.message ??
								'Загрузка отклонена по сравнению с предыдущей успешной загрузкой';
							await this.log(options, `[ОШИБКА] ${errorMessage}`);
							await this.failUpload(options, uploadEntity, errorMessage);
							return this.failResult(errorMessage, {
								originalRows: originalRowsCount,
								jsonRows: validRows.length,
								matchedRows: matchedCount,
								columnIndexes: idxs,
							});
						}
					}

					await this.log(
						options,
						`[ЭТАП 5] Метод "${method.name}" успешен: загружаем ${matchedCount} валидных строк (${matchPct}% от ${validRows.length} кандидатов) в БД`,
					);

					const insertResult = await this.doInsert(
						options,
						uploadEntity,
						mapped,
						validRows,
						originalRowsCount,
						idxs,
						chatgptAttempts,
					);

					await this.log(
						options,
						`[УСПЕХ] Загружено ${insertResult.matchedRows} валидных строк (товар найден + qty>0 + price>0). Валидные строки = строки в БД.`,
					);

					return {
						success: true,
						message: 'Файл успешно обработан',
						originalRows: originalRowsCount,
						jsonRows: validRows.length,
						matchedRows: insertResult.matchedRows,
						chatgptPrompt: method.name === 'ChatGPT' ? null : null,
						columnIndexes: idxs,
					};
				}

				if (method.name === 'ChatGPT' && matchedCount === 0 && mapped.length > 0) {
					const previous: ColumnIndexes[] = [idxs];
					const maxRetries = 4;
					for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
						chatgptAttempts++;
						await this.log(
							options,
							`[ЭТАП 2] ChatGPT повтор (dry-run 0% совпадений) ${attempt}/${maxRetries}. Ранее неудачные варианты: [${previous.map(p => JSON.stringify(p)).join(', ')}]`,
						);
						try {
							const result = await this.chatGptColumnDetectorService.detectIndexes(
								sampledCsvForGpt,
								previous,
							);
							if (result.error || result.indexes == null) {
								await this.log(
									options,
									`[ОШИБКА] ChatGPT повтор: ${result.error ?? 'вернул null'} — пробуем следующий вызов`,
								);
								continue;
							}
							const nextIndexes = result.indexes;
							previous.push(nextIndexes);
							await this.log(
								options,
								`[ЭТАП 2] ChatGPT повтор ${attempt}: новый ответ — индексы ${JSON.stringify(nextIndexes)}`,
							);
							const nextMaxColIndex = Math.max(
								nextIndexes.article,
								nextIndexes.brand,
								nextIndexes.name,
								nextIndexes.qty,
								nextIndexes.price,
							);
							const nextRowsWithEnoughCols = dataRows.filter(
								r => r.length > nextMaxColIndex,
							);
							const nextNonEmptyRows = nextRowsWithEnoughCols.filter(r =>
								[
									nextIndexes.article,
									nextIndexes.brand,
									nextIndexes.name,
									nextIndexes.qty,
									nextIndexes.price,
								].every(i => String(r[i] ?? '').trim() !== ''),
							);
							const remapped: MappedRow[] = nextNonEmptyRows.map(r => ({
								brand_code: this.normalizeBrand(
									String(r[nextIndexes.brand]).trim(),
								),
								oem_code: this.normalizeOem(String(r[nextIndexes.article]).trim()),
								qty: parseQuantity(String(r[nextIndexes.qty])),
								price: this.toNumber(r[nextIndexes.price]),
								name: String(r[nextIndexes.name]).trim(),
							}));
							const remappedValid = remapped.filter(m => m.qty > 0 && m.price > 0);
							if (remappedValid.length < remapped.length) {
								await this.log(
									options,
									`[ЭТАП 3] ChatGPT повтор ${attempt}: после смены колонок исключено ${remapped.length - remappedValid.length} строк с qty=0 или price=0`,
								);
							}
							if (remappedValid.length === 0) {
								await this.log(
									options,
									`[ЭТАП 3] ChatGPT повтор ${attempt}: нет валидных строк (qty>0, price>0) при новых индексах — пробуем следующий вариант`,
								);
								continue;
							}

							const first5Retry = remappedValid.slice(0, 5).map(m => ({
								article: m.oem_code,
								brand: m.brand_code,
								name: m.name,
								qty: m.qty,
								price: m.price,
							}));
							await this.log(
								options,
								`[ЭТАП 3] ChatGPT повтор ${attempt}: первые 5 строк (article, brand, name, qty, price): ${JSON.stringify(first5Retry)}`,
							);

							const retryMatched = await this.dryRunMatchCount(remappedValid);
							const retryRate =
								remappedValid.length > 0 ? retryMatched / remappedValid.length : 0;
							const retryPct = Math.round(retryRate * 100);
							const retrySuccess = retryRate >= MATCH_RATE_THRESHOLD;
							await this.log(
								options,
								`[ЭТАП 4] Метод "ChatGPT" повтор ${attempt}: кандидатов = ${remappedValid.length}, валидных (товар найден + qty>0 + price>0) = ${retryMatched}, доля = ${retryPct}%. Результат: ${retrySuccess ? 'УСПЕХ (≥50%)' : 'неудача'}`,
							);
							if (retrySuccess) {
								if (usePreviousUploadValidation) {
									const previousUploadValidation =
										await this.validateAgainstPreviousUpload(
											options,
											uploadEntity,
											remappedValid,
										);
									if (!previousUploadValidation.isValid) {
										const errorMessage =
											previousUploadValidation.message ??
											'Загрузка отклонена по сравнению с предыдущей успешной загрузкой';
										await this.log(options, `[ОШИБКА] ${errorMessage}`);
										await this.failUpload(options, uploadEntity, errorMessage);
										return this.failResult(errorMessage, {
											originalRows: originalRowsCount,
											jsonRows: remappedValid.length,
											matchedRows: retryMatched,
											columnIndexes: nextIndexes,
										});
									}
								}

								await this.log(
									options,
									`[ЭТАП 5] ChatGPT повтор ${attempt}: загружаем ${retryMatched} валидных строк (${retryPct}% от ${remappedValid.length} кандидатов) в БД`,
								);
								const insertResult = await this.doInsert(
									options,
									uploadEntity,
									remappedValid,
									validRows,
									originalRowsCount,
									nextIndexes,
									chatgptAttempts,
								);
								await this.log(
									options,
									`[УСПЕХ] Загружено ${insertResult.matchedRows} валидных строк (товар найден + qty>0 + price>0). Валидные строки = строки в БД.`,
								);
								return {
									success: true,
									message: 'Файл успешно обработан',
									originalRows: originalRowsCount,
									jsonRows: remappedValid.length,
									matchedRows: insertResult.matchedRows,
									columnIndexes: nextIndexes,
								};
							}
							await this.log(
								options,
								`[ЭТАП 4] Метод "ChatGPT" повтор ${attempt}: отказ — ${retryPct}% < 50%. Пробуем другой набор индексов.`,
							);
						} catch {
							// продолжаем со следующей попыткой
						}
					}
				}

				await this.log(
					options,
					`[ЭТАП 4] Метод "${method.name}": отказ — ${matchPct}% < 50% (валидных ${matchedCount} из ${validRows.length} кандидатов). Пробуем следующий метод.`,
				);
			}

			const msg = PriceUploadErrors.allMethodsFailed(
				bestMethod,
				Math.round(bestMatchRate * 100),
				bestValid,
				bestMatched,
			);
			await this.log(options, `[ОШИБКА] ${msg}`);
			await this.failUpload(options, uploadEntity, msg);
			return this.failResult(msg, {
				originalRows: originalRowsCount,
				jsonRows: bestValid,
				matchedRows: bestMatched,
			});
		} catch (e) {
			const msg = PriceUploadErrors.processingFailed((e as Error).message);
			await this.log(options, `[ОШИБКА] ${msg}`);
			if (uploadEntity) {
				await this.failUpload(options, uploadEntity, msg);
			}
			return this.failResult(msg);
		}
	}

	private async doInsert(
		options: FileProcessingOptions,
		uploadEntity: PriceListUploadEntity,
		mapped: MappedRow[],
		validRows: unknown[],
		originalRowsCount: number,
		indexes: ColumnIndexes,
		chatgptAttempts = 0,
	): Promise<{ matchedRows: number }> {
		// Валидная строка = товар найден + qty>0 + price>0. Только такие попадают в БД.
		const toInsert = mapped.filter(m => m.qty > 0 && m.price > 0);
		if (toInsert.length < mapped.length) {
			this.logger.warn(
				`Исключено ${mapped.length - toInsert.length} строк (qty=0 или price=0) — невалидны, в БД не попадут`,
			);
		}

		const pricelistCoef =
			typeof uploadEntity.pricelist?.coef === 'number' &&
			Number.isFinite(uploadEntity.pricelist.coef)
				? uploadEntity.pricelist.coef
				: 1;

		let priceMarkupCase = 'null';
		if (
			uploadEntity.pricelist?.autoLoadingFormulas &&
			uploadEntity.pricelist.autoLoadingFormulas.length > 0
		) {
			const caseStatements: string[] = [];
			for (const formula of uploadEntity.pricelist.autoLoadingFormulas) {
				const parsed = this.parsePriceFormula(formula);
				if (parsed && this.validateFormulaSafety(parsed.condition)) {
					const sqlCondition = parsed.condition
						.replace(/price/g, 'b.price')
						.replace(/&&/g, ' AND ');
					caseStatements.push(
						`WHEN ${sqlCondition} THEN round((b.price * ${parsed.multiplier} * ${pricelistCoef})::numeric)`,
					);
				}
			}
			if (caseStatements.length > 0) {
				priceMarkupCase = `CASE ${caseStatements.join(' ')} ELSE null END`;
			}
		}

		const insertSql = `
			WITH payload AS (
				SELECT t.brand_code, t.oem_code, t.qty, t.price, t.name
				FROM json_to_recordset(?::json) AS t(
					brand_code text, oem_code text, qty numeric, price numeric, name text
				)
			),
			batch AS (
				SELECT row_number() OVER () as idx, brand_code, oem_code, qty, price, name
				FROM payload
			)
			INSERT INTO public.price_list_upload_product (qty, price, price_with_markup, name, price_list_upload_id, product_id)
			SELECT DISTINCT ON (b.idx)
				coalesce(floor(b.qty), 0)::bigint,
				coalesce(b.price, 0::numeric),
				${priceMarkupCase},
				b.name,
				${uploadEntity.id},
				p.id
			FROM batch b
			LEFT JOIN prdt.brand br ON upper(trim(br.code)) = upper(trim(b.brand_code))
			LEFT JOIN prdt.brand brm ON brm.id = coalesce(br.main_id, br.id)
			LEFT JOIN prdt.product p ON (p.brand_id = brm.id OR p.brand_id = br.id)
				AND regexp_replace(upper(p.oem), '[^0-9A-ZА-ЯЁ]', '', 'g') = b.oem_code
			WHERE p.id IS NOT NULL
			ORDER BY b.idx, p.id
			RETURNING id, price;
		`;

		let matchedRows = 0;
		const totalCandidates = toInsert.length;
		if (totalCandidates === 0) {
			await this.log(
				options,
				`[ВСТАВКА] uploadId=${uploadEntity.id}: нет строк (qty>0, price>0) для INSERT в price_list_upload_product`,
			);
		} else {
			const batchCount = Math.ceil(totalCandidates / PRICE_UPLOAD_INSERT_BATCH_SIZE);
			await this.log(
				options,
				`[ВСТАВКА] uploadId=${uploadEntity.id}: кандидатов в батчи ${totalCandidates}, размер батча ≤${PRICE_UPLOAD_INSERT_BATCH_SIZE}, число батчей ${batchCount}`,
			);
			for (let offset = 0; offset < toInsert.length; offset += PRICE_UPLOAD_INSERT_BATCH_SIZE) {
				const chunk = toInsert.slice(offset, offset + PRICE_UPLOAD_INSERT_BATCH_SIZE);
				const batchIndex = Math.floor(offset / PRICE_UPLOAD_INSERT_BATCH_SIZE) + 1;
				const inserted = (await this.em
					.getConnection()
					.execute(insertSql, [JSON.stringify(chunk)])) as Array<{
					id: number;
					price: number;
				}>;
				matchedRows += inserted.length;
				await this.log(
					options,
					`[ВСТАВКА] uploadId=${uploadEntity.id}: батч ${batchIndex}/${batchCount}, в чанке строк ${chunk.length}, вставлено в БД ${inserted.length}, всего вставлено ${matchedRows}`,
				);
			}
		}

		await this.em.nativeUpdate(
			PriceListUploadEntity,
			{ id: uploadEntity.id },
			{
				originalRowNumber: originalRowsCount,
				validRows: toInsert.length,
				chatgptAttempts,
				status: PriceListUploadStatus.SUCCESS,
				errorMessage: null,
			},
		);

		return { matchedRows };
	}

	private async failUpload(
		options: FileProcessingOptions,
		entity: PriceListUploadEntity,
		errorMessage: string,
	): Promise<void> {
		try {
			const truncated =
				errorMessage.length > 5000 ? errorMessage.slice(0, 5000) : errorMessage;
			await this.em.nativeUpdate(
				PriceListUploadEntity,
				{ id: entity.id },
				{
					status: PriceListUploadStatus.FAILED,
					errorMessage: truncated,
				},
			);
		} catch (e) {
			this.logger.error(`Не удалось обновить статус на FAILED: ${(e as Error).message}`);
		}
	}

	private failResult(
		message: string,
		overrides?: Partial<FileProcessingResult>,
	): FileProcessingResult {
		return {
			success: false,
			message,
			originalRows: 0,
			jsonRows: 0,
			matchedRows: 0,
			chatgptPrompt: null,
			columnIndexes: null,
			...overrides,
		};
	}
}
