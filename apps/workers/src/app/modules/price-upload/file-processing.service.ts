import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, CreateRequestContext, QueryOrder } from '@mikro-orm/core';
import { basename as pathBasename } from 'path';

import { PriceListUploadStatus, PriceListUploadEntity, parseQuantity } from '@ets/service';
import { CoreConfig } from '@ets/config';
import { NasFilePreviewService } from './nas-file-preview.service';
import { PriceUploadErrors, type ColumnDetectionMethod } from './price-upload-error-messages';
import type { ColumnIndexes } from './price-upload-column-indexes';

/**
 * Валидация dry-run (автомаппинг по uploadMapping из БД):
 * - Валидная строка = товар найден в БД + qty>0 + price>0. Этот же набор идёт в БД.
 * - Кандидаты = строки с qty>0, price>0 (все поля заполнены)
 * - Метод успешен, если валидных (найдено товаров) / кандидатов >= 50%
 */
const MATCH_RATE_THRESHOLD = 0.5;

/** Сколько непустых строк из середины файла писать в лог (JSON). */
const SAMPLE_ROWS_FOR_LOG = 10;

/** Чтобы не держать гигантский JSON и один долгий INSERT; между батчами event loop отдаёт BullMQ продлить lock. */
const PRICE_UPLOAD_INSERT_BATCH_SIZE = 8000;

/** Для логов: `count` строк из середины массива (центрировано), 1-based индекс первой строки в исходном массиве. */
function sliceMiddleForLog<T>(arr: readonly T[], count: number): { slice: T[]; startIndex1Based: number } {
	const n = arr.length;
	if (n === 0) {
		return { slice: [], startIndex1Based: 1 };
	}
	const take = Math.min(count, n);
	const start0 = Math.floor((n - take) / 2);
	return { slice: arr.slice(start0, start0 + take), startIndex1Based: start0 + 1 };
}

/** В логах номера колонок = как в файле (1..N); в коде индекс массива на 1 меньше. */
function columnIndexesForLog(idxs: ColumnIndexes): Record<keyof ColumnIndexes, number> {
	return {
		article: idxs.article + 1,
		brand: idxs.brand + 1,
		name: idxs.name + 1,
		qty: idxs.qty + 1,
		price: idxs.price + 1,
	};
}

function columnIndexesForLogJson(idxs: ColumnIndexes): string {
	return JSON.stringify(columnIndexesForLog(idxs));
}

/** Образец строк: JSON-массив `{ row, cells: { "1": "…", … } }` — номера колонок с 1. */
function sampleRawRowsJson(
	rows: readonly (readonly unknown[])[],
	start1: number,
	maxCols: number,
): string {
	const payload = rows.map((r, i) => ({
		row: start1 + i,
		cells: Object.fromEntries(
			Array.from({ length: maxCols }, (_, j) => [
				String(j + 1),
				String((r[j] ?? '') as string).trim(),
			]),
		),
	}));
	return JSON.stringify(payload);
}

/** Роли полей в том же порядке, что и в uploadMapping в БД. */
const UPLOAD_MAPPING_ROLES = ['article', 'brand', 'name', 'price', 'qty'] as const;

/** Человекочитаемые имена полей (как в карточке прайса: порядок чисел в uploadMapping). */
const UPLOAD_MAPPING_ROLE_RU: Record<
	(typeof UPLOAD_MAPPING_ROLES)[number],
	string
> = {
	article: 'артикул',
	brand: 'бренд',
	name: 'наименование',
	price: 'цена',
	qty: 'остаток',
};

/** Для лога при отсутствии кандидатов: по каждому полю — имя, индекс в массиве БД, № колонки в файле, сколько пустых. */
function formatEmptyCellsByUploadMapping(
	mapping1Based: readonly number[],
	rowsCount: number,
	counts: Record<(typeof UPLOAD_MAPPING_ROLES)[number], number>,
): string {
	return UPLOAD_MAPPING_ROLES.map((role, idx) => {
		const col = mapping1Based[idx] ?? 0;
		const label = UPLOAD_MAPPING_ROLE_RU[role];
		const n = counts[role];
		return (
			`${label}: пустая ячейка в ${n} из ${rowsCount} строк ` +
			`(в БД pricelist.uploadMapping[${idx}], в файле колонка №${col}, счёт с 1 как в Excel/карточке)`
		);
	}).join(' | ');
}

/**
 * Значения из строки по номерам колонок из БД (с 1).
 * Ключи для лога: `{номер_колонки}_{роль}` — например `4_article`, `15_price` (как в uploadMapping).
 */
function rowCellRecordByMappingKeys(
	row: readonly unknown[] | undefined,
	mapping1Based: readonly number[],
): Record<string, string> {
	const r = row ?? [];
	const entries: [string, string][] = mapping1Based.map((col1, idx) => {
		const role = UPLOAD_MAPPING_ROLES[idx];
		const i0 = col1 - 1;
		const t =
			i0 >= 0 && i0 < r.length ? String(r[i0] ?? '').trim() : '';
		return [`${col1}_${role}`, t];
	});
	return Object.fromEntries(entries);
}

/** Образец по uploadMapping: JSON, ключи ячеек `{N}_{role}`, плюс `row`. */
function sampleUploadMappingRowsJson(
	rows: readonly (readonly unknown[])[],
	start1: number,
	mapping1Based: readonly number[],
): string {
	const payload = rows.map((r, i) => ({
		row: start1 + i,
		...rowCellRecordByMappingKeys(r, mapping1Based),
	}));
	return JSON.stringify(payload);
}

/**
 * Единая схема логов (читать сверху вниз по одному job / Bull).
 * Порядок выполнения кода:
 * [0·старт] — вход в обработку, upload, прайс.
 * [1·файл] — чтение CSV/XLSX/XLS, число строк.
 * [2·контекст] — сводка, uploadMapping, «дорожная карта» шагов, сырой образец из файла (cells — номера колонок с 1).
 * [3·колонки] — применённый маппинг, образец строк с ключами {N}_article|brand|…
 * [4·кандидаты] — отбор строк (все поля + цена/остаток > 0), образцы при ошибке.
 * [5·матчинг] — сопоставление с каталогом prdt (порог 50%).
 * [7·прошлая загрузка] — при включённом контроле, после [5] и до [6].
 * [6·запись в БД] — INSERT в price_list_upload_product батчами.
 * [8·итог] — успешное завершение.
 */
const PRICE_UPLOAD_LOG = {
	s0: (detail: string) => `[Прайс·загрузка][0·старт] ${detail}`,
	s1: (detail: string) => `[Прайс·загрузка][1·файл] ${detail}`,
	s2: (detail: string) => `[Прайс·загрузка][2·контекст] ${detail}`,
	s3: (m: ColumnDetectionMethod, detail: string) =>
		`[Прайс·загрузка][3·колонки·${m}] ${detail}`,
	s4: (m: ColumnDetectionMethod, detail: string) =>
		`[Прайс·загрузка][4·кандидаты·${m}] ${detail}`,
	s5: (m: ColumnDetectionMethod, detail: string) =>
		`[Прайс·загрузка][5·матчинг·${m}] ${detail}`,
	s6: (detail: string) => `[Прайс·загрузка][6·запись в БД] ${detail}`,
	s7: (detail: string) => `[Прайс·загрузка][7·прошлая загрузка] ${detail}`,
	s8: (detail: string) => `[Прайс·загрузка][8·итог] ${detail}`,
} as const;

export interface FileProcessingResult {
	success: boolean;
	message: string;
	originalRows: number;
	jsonRows: number;
	matchedRows: number;
	chatgptPrompt?: string | null;
	/** Индексы колонок в массиве ячеек строки после парсинга файла (0-based), не как в БД. */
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
				PRICE_UPLOAD_LOG.s7(
					'Предыдущая успешная загрузка по этому прайсу не найдена — сравнение с историей не выполняется',
				),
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
				PRICE_UPLOAD_LOG.s7(
					`Загрузка #${previousUpload.id}: пересечения товаров с текущим матчингом нет; валидных строк в прошлый раз=${previousValidRows}, сейчас после матчинга=${currentValidRows} (отклонение по числу строк ${rowsDiffPct}%)`,
				),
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
			PRICE_UPLOAD_LOG.s7(
				`Сравнение с загрузкой #${previousUpload.id}: валидных строк ${previousValidRows} → ${currentValidRows} (${rowsDiffPct}%); товаров в пересечении=${overlapCount}; сумма qty по пересечению ${previousQty} → ${currentQty} (${qtyDiffPct}%); сумма цен из файла (price без наценки) ${previousPrice} → ${currentPrice} (${priceDiffPct}%)`,
			),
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
			PRICE_UPLOAD_LOG.s0(`Начало обработки файла: ${finalName}, uploadId=${uploadId}`),
		);
		await this.log(
			options,
			PRICE_UPLOAD_LOG.s0(
				`Контроль с предыдущей успешной загрузкой: ${usePreviousUploadValidation ? 'включён' : 'выключен'}`,
			),
		);

		try {
			if (passedUploadEntity) {
				uploadEntity = passedUploadEntity;
				await this.log(options, PRICE_UPLOAD_LOG.s0('Используется переданная запись upload из вызывающего кода'));
			} else {
				uploadEntity = await this.em.findOneOrFail(
					PriceListUploadEntity,
					{ id: uploadId },
					{ populate: ['pricelist', 'user'] },
				);
				await this.log(
					options,
					PRICE_UPLOAD_LOG.s0(
						`Загружена запись price_list_upload из БД, pricelistId=${uploadEntity.pricelist?.id ?? 'н/д'}`,
					),
				);
			}

			const priceListId = uploadEntity.pricelist?.id;

			if (!priceListId) {
				const msg = PriceUploadErrors.noPricelist(uploadId);
				await this.log(options, `[ОШИБКА] ${msg}`);
				throw new Error(msg);
			}

			// Phase 1: чтение файла (CSV, xlsx, xls) — без сохранения в CSV
			await this.log(options, PRICE_UPLOAD_LOG.s1('Чтение файла (CSV / XLSX / XLS)…'));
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
			await this.log(
				options,
				PRICE_UPLOAD_LOG.s1(`Парсер вернул строк (включая пустые): ${originalRowsCount}`),
			);

			const nonEmptyAll = rows.filter(
				r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''),
			);
			const dataRows = nonEmptyAll;
			const colCount = Math.max(...nonEmptyAll.slice(0, 100).map(r => (r ?? []).length), 0);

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
				? 'в карточке прайса поле uploadMapping пустое'
				: !Array.isArray(mapping)
					? `ожидался массив из 5 чисел, получен тип ${typeof mapping}`
					: mapping.length < 5
						? `в массиве ${mapping.length} чисел, нужно ровно 5`
						: !mapping.every(
									(v: unknown) =>
										typeof v === 'number' && Number.isFinite(v) && v >= 1,
							  )
							? `нужны пять целых >= 1 (номера колонок с 1), сейчас: ${JSON.stringify(mapping)}`
							: maxMappingCol > colCount
								? `маппинг ссылается на колонку №${maxMappingCol}, а в первых строках файла не больше ${colCount} — схема файла изменилась или маппинг устарел`
								: 'OK';

			await this.log(
				options,
				PRICE_UPLOAD_LOG.s2(
					`Сводка: всего строк из парсера=${originalRowsCount}, непустых строк=${nonEmptyAll.length} (строка без ни одной непустой ячейки отброшена).`,
				),
			);
			if (hasValidMapping && mapping && Array.isArray(mapping) && mapping.length >= 5) {
				const m = mapping as number[];
				await this.log(
					options,
					PRICE_UPLOAD_LOG.s2(
						`uploadMapping в карточке прайса: ${JSON.stringify(m)} (колонки с 1: артикул=${m[0]}, бренд=${m[1]}, наим=${m[2]}, цена=${m[3]}, остаток=${m[4]}). Проверка: ${mappingReason}`,
					),
				);
			} else {
				await this.log(
					options,
					PRICE_UPLOAD_LOG.s2(
						`uploadMapping: ${JSON.stringify(mapping ?? null)} — загрузка невозможна: ${mappingReason}`,
					),
				);
			}
			await this.log(
				options,
				PRICE_UPLOAD_LOG.s2(
					`Непустых строк в файле (для разбора): ${dataRows.length}. Цепочка в логе: [3·колонки] → [4·кандидаты] → [5·матчинг ≥50%] → при включённом контроле [7·прошлая загрузка] (ещё до вставки) → [6·запись в БД] → [8·итог].`,
				),
			);
			await this.log(
				options,
				PRICE_UPLOAD_LOG.s2(
					`Отказы: невалидный uploadMapping — шаг [3] и текст из валидатора; нет кандидатов (пустые поля по колонкам из карточки или цена/остаток не >0) — [4], подробная причина дублируется в price_list_upload.errorMessage; матчинг с каталогом <50% — [5] (это не «пустые колонки», а нет совпадений в prdt); отклонение к прошлой загрузке — [7]; ошибка чтения файла / нет прайса — строка [ОШИБКА] у шагов [1] или до [3].`,
				),
			);

			const { slice: sampleRowsMid, startIndex1Based: sampleRowsStart } = sliceMiddleForLog(
				nonEmptyAll,
				SAMPLE_ROWS_FOR_LOG,
			);
			const maxCols = Math.max(colCount, ...sampleRowsMid.map(r => (r ?? []).length), 1);
			const sampleRowsEnd = sampleRowsStart + sampleRowsMid.length - 1;
			const rawSampleJson = sampleRawRowsJson(sampleRowsMid, sampleRowsStart, maxCols);
			await this.log(
				options,
				PRICE_UPLOAD_LOG.s2(
					`Сырой фрагмент без привязки к uploadMapping: строки ${sampleRowsStart}–${sampleRowsEnd} из ${nonEmptyAll.length} непустых; в JSON у каждой строки — row, cells: ключи "1","2",… — номер колонки в файле (с 1). Колонок не больше ${maxCols}. ${rawSampleJson}`,
				),
			);

			/** БД: uploadMapping — номера колонок с 1 (A=1 …); строка файла — массив с 0. */
			const resolveUploadMappingIndexes = (): ColumnIndexes | null => {
				if (!hasValidMapping || !mapping || mapping.length < 5) return null;
				const m = mapping as number[];
				const maxMappingCol = Math.max(m[0], m[1], m[2], m[3], m[4]);
				if (maxMappingCol > colCount) return null;
				return {
					article: m[0] - 1,
					brand: m[1] - 1,
					name: m[2] - 1,
					price: m[3] - 1,
					qty: m[4] - 1,
				};
			};

			let indexes: ColumnIndexes | null = null;
			try {
				indexes = resolveUploadMappingIndexes();
			} catch (e) {
				await this.failUpload(options, uploadEntity, (e as Error).message);
				return this.failResult((e as Error).message);
			}

			const methodName = 'автомаппинг' as ColumnDetectionMethod;

			if (!indexes) {
				await this.log(
					options,
					PRICE_UPLOAD_LOG.s3(methodName, `Колонки из карточки прайса не применены: ${mappingReason}`),
				);
				const failMsg = PriceUploadErrors.automappingNotApplied(mappingReason);
				await this.log(options, `[ОШИБКА] ${failMsg}`);
				await this.failUpload(options, uploadEntity, failMsg);
				return this.failResult(failMsg, {
					originalRows: originalRowsCount,
					jsonRows: 0,
					matchedRows: 0,
				});
			}

			const idxs = indexes;
			await this.log(
				options,
				PRICE_UPLOAD_LOG.s3(
					methodName,
					`Чтение из файла по этим позициям колонок (в БД в uploadMapping они с 1, здесь для контроля то же): ${columnIndexesForLogJson(idxs)}`,
				),
			);
			if (hasValidMapping && mapping && Array.isArray(mapping) && mapping.length >= 5) {
				const m = mapping as number[];
				const rowsForUploadMapLog = dataRows.length > 0 ? dataRows : nonEmptyAll;
				const { slice: umMid, startIndex1Based: umStart } = sliceMiddleForLog(
					rowsForUploadMapLog,
					SAMPLE_ROWS_FOR_LOG,
				);
				const umEnd = umStart + umMid.length - 1;
				const scopeNote = 'все непустые строки файла';
				const umJson = sampleUploadMappingRowsJson(umMid, umStart, m);
				await this.log(
					options,
					PRICE_UPLOAD_LOG.s3(
						methodName,
						`Образец тех же строк через uploadMapping (${scopeNote}: ${umStart}–${umEnd} из ${rowsForUploadMapLog.length}). JSON: у каждой строки row и пары ключ=значение вида "N_role" (N — номер колонки из карточки прайса), например "4_article". ${umJson}`,
					),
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
						const mWide = mapping as number[];
						const maxColInMapping = Math.max(
							mWide[0],
							mWide[1],
							mWide[2],
							mWide[3],
							mWide[4],
						);
						failReason =
							`ни у одной строки недостаточно столбцов: для маппинга нужны колонки до №${maxColInMapping} включительно (счёт с 1, как в Excel/в карточке), ` +
							`а в строках файла не больше ${firstLen}. Массив uploadMapping в карточке: ${JSON.stringify(mWide)}.`;
					} else if (nonEmptyRows.length === 0) {
						const emptyArticle = rowsWithEnoughCols.filter(
							r => String(r[idxs.article] ?? '').trim() === '',
						).length;
						const emptyBrand = rowsWithEnoughCols.filter(
							r => String(r[idxs.brand] ?? '').trim() === '',
						).length;
						const emptyName = rowsWithEnoughCols.filter(
							r => String(r[idxs.name] ?? '').trim() === '',
						).length;
						const emptyPrice = rowsWithEnoughCols.filter(
							r => String(r[idxs.price] ?? '').trim() === '',
						).length;
						const emptyQty = rowsWithEnoughCols.filter(
							r => String(r[idxs.qty] ?? '').trim() === '',
						).length;
						const counts = {
							article: emptyArticle,
							brand: emptyBrand,
							name: emptyName,
							price: emptyPrice,
							qty: emptyQty,
						};
						const mMap = mapping as number[];
						failReason =
							`в ${rowsWithEnoughCols.length} строках достаточной ширины ни одна не даёт сразу все пять непустых полей. ` +
							formatEmptyCellsByUploadMapping(mMap, rowsWithEnoughCols.length, counts) +
							`. Имена заголовков столбцов из Excel сюда не подставляются — ориентируйтесь на № колонки в карточке. ` +
							`Если почти все строки пусты по «наименование» — проверьте номер этой колонки; если по «остаток» — при нескольких складах остаток может быть в других колонках, не в выбранной.`;
					} else {
						const mPv = mapping as number[];
						const withQtyGt0 = nonEmptyRows.filter(
							r => parseQuantity(String(r[idxs.qty])) > 0,
						).length;
						const withPriceGt0 = nonEmptyRows.filter(
							r => this.toNumber(r[idxs.price]) > 0,
						).length;
						failReason =
							`в ${nonEmptyRows.length} строках все пять полей непустые, но ни в одной одновременно не выполняется остаток>0 и цена>0. ` +
							`Остаток читается из uploadMapping[4] (колонка файла №${mPv[4]}), цена из uploadMapping[3] (№${mPv[3]}), счёт столбцов с 1. ` +
							`Строк с остатком>0: ${withQtyGt0}; с ценой>0: ${withPriceGt0} (из ${nonEmptyRows.length} с заполненными ячейками).`;
					}
					let sampleRow: string[] | undefined;
					if (nonEmptyRows.length > 0) {
						sampleRow = nonEmptyRows[0];
					} else if (rowsWithEnoughCols.length > 0) {
						sampleRow = sliceMiddleForLog(rowsWithEnoughCols, 1).slice[0] as string[];
					} else {
						sampleRow = dataRows[0];
					}
					const sampleCells =
						sampleRow && sampleRow.length > 0
							? ` | образец ${columnIndexesForLogJson(idxs)}: ячеек в строке=${sampleRow.length}, артикул=${JSON.stringify(String(sampleRow[idxs.article] ?? '').trim())}, бренд=${JSON.stringify(String(sampleRow[idxs.brand] ?? '').trim())}, наименование=${JSON.stringify(String(sampleRow[idxs.name] ?? '').trim())}, цена=${JSON.stringify(String(sampleRow[idxs.price] ?? '').trim())}, остаток=${JSON.stringify(String(sampleRow[idxs.qty] ?? '').trim())}`
							: '';
					await this.log(
						options,
						PRICE_UPLOAD_LOG.s4(
							methodName,
							`Нет кандидатов: нужны непустые артикул, бренд, наименование, цена и остаток, затем остаток>0 и цена>0. Причина: ${failReason}.${sampleCells}`,
						),
					);
					const rowsForPreview =
						nonEmptyRows.length > 0 ? nonEmptyRows : rowsWithEnoughCols;
					const { slice: previewMid, startIndex1Based: previewMidStart } = sliceMiddleForLog(
						rowsForPreview,
						SAMPLE_ROWS_FOR_LOG,
					);
					const mPreview = mapping as number[];
					const middlePreviewJson = previewMid.map((r, i) => ({
						row: previewMidStart + i,
						...rowCellRecordByMappingKeys(r, mPreview),
					}));
					const previewMidEnd = previewMidStart + previewMid.length - 1;
					await this.log(
						options,
						PRICE_UPLOAD_LOG.s4(
							methodName,
							`Образец из середины выборки (строки ${previewMidStart}–${previewMidEnd} из ${rowsForPreview.length}), те же ключи JSON, что в [3·колонки]: ${JSON.stringify(middlePreviewJson)}`,
						),
					);
					const noCandMsg = PriceUploadErrors.noCandidateRowsAfterMapping(
						`${failReason}${sampleCells}`,
					);
					await this.log(options, `[ОШИБКА] ${noCandMsg}`);
					await this.failUpload(options, uploadEntity, noCandMsg);
					return this.failResult(noCandMsg, {
						originalRows: originalRowsCount,
						jsonRows: 0,
						matchedRows: 0,
						columnIndexes: idxs,
					});
				}

				await this.log(
					options,
					PRICE_UPLOAD_LOG.s4(
						methodName,
						`Кандидатов для матчинга с каталогом — ${validRows.length} (все пять полей заполнены, остаток>0, цена>0).`,
					),
				);

				const mapped: MappedRow[] = validRows.map(r => ({
					brand_code: this.normalizeBrand(String(r[idxs.brand]).trim()),
					oem_code: this.normalizeOem(String(r[idxs.article]).trim()),
					qty: parseQuantity(String(r[idxs.qty])),
					price: this.toNumber(r[idxs.price]),
					name: String(r[idxs.name]).trim(),
				}));

				const { slice: mappedMid, startIndex1Based: mappedMidStart } = sliceMiddleForLog(
					mapped,
					SAMPLE_ROWS_FOR_LOG,
				);
				const mappedSampleJson = mappedMid.map(m => ({
					article: m.oem_code,
					brand: m.brand_code,
					name: m.name,
					qty: m.qty,
					price: m.price,
				}));
				const mappedMidEnd = mappedMidStart + mappedMid.length - 1;
				await this.log(
					options,
					PRICE_UPLOAD_LOG.s4(
						methodName,
						`Образец кандидатов после нормализации (для поиска в каталоге; позиции ${mappedMidStart}–${mappedMidEnd} из ${mapped.length}): ${JSON.stringify(mappedSampleJson)}`,
					),
				);

				const matchedCount = await this.dryRunMatchCount(mapped);
				const matchRate = validRows.length > 0 ? matchedCount / validRows.length : 0;
				const matchPct = Math.round(matchRate * 100);
				const success = matchRate >= MATCH_RATE_THRESHOLD;

				await this.log(
					options,
					PRICE_UPLOAD_LOG.s5(
						methodName,
						`Сопоставление с каталогом товаров: кандидатов ${validRows.length}, совпадений ${matchedCount}, доля ${matchPct}% (нужно ≥50%). ${success ? 'Порог выполнен — дальше запись в БД.' : 'Ниже порога — вставка не выполняется.'}`,
					),
				);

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
						PRICE_UPLOAD_LOG.s6(
							`Начало записи [6]: в каталоге подтверждено ${matchedCount} из ${validRows.length} кандидатов (${matchPct}%).${usePreviousUploadValidation ? ' Контроль [7·прошлая загрузка] уже выполнен выше — при отклонении вставка не дошла бы сюда.' : ''}`,
						),
					);

					const insertResult = await this.doInsert(
						options,
						uploadEntity,
						mapped,
						validRows,
						originalRowsCount,
						idxs,
					);

					await this.log(
						options,
						PRICE_UPLOAD_LOG.s8(
							`Успех: в price_list_upload_product записано строк ${insertResult.matchedRows} (товар найден в каталоге, остаток>0, цена>0).`,
						),
					);

					return {
						success: true,
						message: 'Файл успешно обработан',
						originalRows: originalRowsCount,
						jsonRows: validRows.length,
						matchedRows: insertResult.matchedRows,
						chatgptPrompt: null,
						columnIndexes: idxs,
					};
				}

				await this.log(
					options,
					PRICE_UPLOAD_LOG.s5(
						methodName,
						`Матчинг ${matchPct}% — мало совпадений с каталогом (${matchedCount} из ${validRows.length} кандидатов).`,
					),
				);

			const msg = PriceUploadErrors.catalogMatchBelowThreshold(
				matchPct,
				validRows.length,
				matchedCount,
			);
			await this.log(options, `[ОШИБКА] ${msg}`);
			await this.failUpload(options, uploadEntity, msg);
			return this.failResult(msg, {
				originalRows: originalRowsCount,
				jsonRows: validRows.length,
				matchedRows: matchedCount,
				columnIndexes: idxs,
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
	): Promise<{ matchedRows: number }> {
		// Валидная строка = товар найден + qty>0 + price>0. Только такие попадают в БД.
		const toInsert = mapped.filter(m => m.qty > 0 && m.price > 0);
		if (toInsert.length < mapped.length) {
			await this.log(
				options,
				PRICE_UPLOAD_LOG.s6(
					`Перед INSERT: отброшено ${mapped.length - toInsert.length} из ${mapped.length} строк матчинга (qty=0 или price=0) — в таблицу не попадут.`,
				),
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
				PRICE_UPLOAD_LOG.s6(
					`uploadId=${uploadEntity.id}: нечего вставлять в price_list_upload_product (нет строк с qty>0 и price>0 после матчинга)`,
				),
			);
		} else {
			const batchCount = Math.ceil(totalCandidates / PRICE_UPLOAD_INSERT_BATCH_SIZE);
			await this.log(
				options,
				PRICE_UPLOAD_LOG.s6(
					`uploadId=${uploadEntity.id}: к INSERT подготовлено строк ${totalCandidates}, размер батча ≤${PRICE_UPLOAD_INSERT_BATCH_SIZE}, батчей ${batchCount}`,
				),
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
					PRICE_UPLOAD_LOG.s6(
						`uploadId=${uploadEntity.id}: батч ${batchIndex}/${batchCount}, в чанке ${chunk.length} строк, вставлено ${inserted.length}, накопленно ${matchedRows}`,
					),
				);
			}
		}

		await this.em.nativeUpdate(
			PriceListUploadEntity,
			{ id: uploadEntity.id },
			{
				originalRowNumber: originalRowsCount,
				validRows: toInsert.length,
				chatgptAttempts: 0,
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
