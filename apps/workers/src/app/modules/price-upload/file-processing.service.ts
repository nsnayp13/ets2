import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, CreateRequestContext } from '@mikro-orm/core';
import { promises as fs } from 'node:fs';
import {
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
	basename as pathBasename,
	extname as pathExtname,
} from 'path';

import { PriceListUploadStatus, PriceListUploadEntity, parseQuantity } from '@ets/service';
import { CoreConfig } from '@ets/config';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService, ColumnIndexes } from './chatgpt-column-detector.service';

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
	uploadId: number; // ID записи price_list_upload (обязательно!)
	uploadEntity?: PriceListUploadEntity; // Опционально передать уже загруженную entity для оптимизации
	filePath: string; // Путь к файлу для обработки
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

	private normalizeBrand(value: unknown): string {
		return String(value ?? '')
			.trim()
			.toUpperCase();
	}

	private normalizeOem(value: unknown): string {
		// Разрешаем только цифры и буквы латиницы/кириллицы, остальное удаляем
		return String(value ?? '')
			.toUpperCase()
			.replace(/[^0-9A-ZА-ЯЁ]/g, '');
	}

	/**
	 * Валидирует формулу на безопасность (защита от SQL-инъекций)
	 * Разрешены только: price, цифры, операторы сравнения, &&, *, точка, пробелы
	 */
	private validateFormulaSafety(formula: string): boolean {
		// Разрешаем только безопасные символы
		const safePattern = /^[price0-9\s<>=&*.()]+$/i;
		if (!safePattern.test(formula)) {
			this.logger.warn(`Invalid formula detected (unsafe characters): ${formula}`);
			return false;
		}

		// Запрещаем опасные SQL ключевые слова
		const dangerousKeywords =
			/\b(DROP|DELETE|UPDATE|INSERT|CREATE|ALTER|EXEC|EXECUTE|TRUNCATE|;|--)\b/i;
		if (dangerousKeywords.test(formula)) {
			this.logger.error(`Dangerous SQL keywords detected in formula: ${formula}`);
			return false;
		}

		return true;
	}

	/**
	 * Парсит формулу прайс-листа в объект с условием и множителем
	 * @param formula - строка формулы вида "price<8000&&price*1.15"
	 * @returns объект с условием и множителем или null если формула невалидна
	 */
	private parsePriceFormula(formula: string): { condition: string; multiplier: number } | null {
		try {
			const cleanFormula = formula.trim();

			// Проверяем безопасность формулы
			if (!this.validateFormulaSafety(cleanFormula)) {
				this.logger.error(`Formula failed safety validation: ${cleanFormula}`);
				return null;
			}

			// Ищем последний && - разделитель между условием и выражением с множителем
			const lastAndIndex = cleanFormula.lastIndexOf('&&');
			if (lastAndIndex === -1) {
				return null;
			}

			// Условие - всё до последнего &&
			const condition = cleanFormula.substring(0, lastAndIndex).trim();

			// Выражение с множителем - всё после последнего &&
			const multiplierExpression = cleanFormula.substring(lastAndIndex + 2).trim();

			// Извлекаем множитель из выражения типа "price*1.15"
			const multiplyIndex = multiplierExpression.lastIndexOf('*');
			if (multiplyIndex === -1) {
				return null;
			}

			const multiplierPart = multiplierExpression.substring(multiplyIndex + 1);
			const multiplier = parseFloat(multiplierPart);

			if (isNaN(multiplier) || multiplier <= 0) {
				return null;
			}

			return { condition, multiplier };
		} catch (error) {
			this.logger.error(`Error parsing price formula: ${formula}`, error);
			return null;
		}
	}

	@CreateRequestContext()
	async processFile(options: FileProcessingOptions): Promise<FileProcessingResult> {
		const { uploadId, uploadEntity: passedUploadEntity, filePath } = options;
		const finalName = pathBasename(filePath);

		console.log(
			`\x1b[35m\x1b[1m\n╔════════════════════════════════════════════════════════════════╗\x1b[0m`,
		);
		console.log(`\x1b[35m\x1b[1m║  🚀 STARTING FILE PROCESSING\x1b[0m`);
		console.log(`\x1b[35m\x1b[1m║  File: ${finalName}\x1b[0m`);
		console.log(`\x1b[35m\x1b[1m║  uploadId: ${uploadId}\x1b[0m`);
		console.log(
			`\x1b[35m\x1b[1m╚════════════════════════════════════════════════════════════════╝\x1b[0m\n`,
		);

		try {
			console.log(`\x1b[36m🗄️  Step 1: Getting price_list_upload record...\x1b[0m`);

			// Загружаем uploadEntity если не передан
			let uploadEntity: PriceListUploadEntity;
			if (passedUploadEntity) {
				console.log('[PROCESS_FILE] Using passed uploadEntity (skipping DB fetch)');
				uploadEntity = passedUploadEntity;
			} else {
				uploadEntity = await this.em.findOneOrFail(
					PriceListUploadEntity,
					{ id: uploadId },
					{ populate: ['pricelist', 'user'] },
				);
				console.log('[PROCESS_FILE] Loaded uploadEntity from DB');
			}

			console.log('========================================');
			console.log(`[PROCESS_FILE] ✅ Found uploadEntity: id=${uploadEntity.id}`);
			console.log(`  filename: ${uploadEntity.filename}`);
			console.log(`  pricelistId: ${uploadEntity.pricelist?.id}`);
			console.log(`  userId: ${uploadEntity.user?.id || 'null'}`);
			console.log('========================================');

			const priceListId = uploadEntity.pricelist?.id;
			const userId = uploadEntity.user?.id || null;

			if (!priceListId) {
				throw new Error(`No pricelist found for upload ${uploadId}`);
			}

			console.log(`\x1b[36m📄 Step 2: Creating CSV preview...\x1b[0m`);

			// Создаем CSV превью
			let csvPath = '';
			try {
				const uidTag = userId != null ? String(userId).trim() : '';
				csvPath = await this.nasFilePreviewService.createPreviewCsv(filePath, uidTag);
				console.log(`\x1b[32m✓ CSV preview created: ${csvPath}\x1b[0m`);
			} catch (e) {
				this.logger.debug?.(
					`CSV preview skipped/failed for ${finalName}: ${(e as Error).message}`,
				);
			}

			if (!csvPath) {
				const errorMessage = 'Failed to create CSV preview';
				// Обновляем статус на FAILED и сохраняем ошибку в БД
				if (uploadEntity) {
					try {
						const truncatedError =
							errorMessage.length > 5000 ? errorMessage.slice(0, 5000) : errorMessage;
						await this.em.nativeUpdate(
							PriceListUploadEntity,
							{ id: uploadEntity.id },
							{
								status: PriceListUploadStatus.FAILED,
								errorMessage: truncatedError,
							},
						);
						this.logger.log(
							`Updated status to FAILED for uploadEntity id: ${uploadEntity.id} - ${errorMessage}`,
						);
					} catch (updateErr) {
						this.logger.error(
							`Failed to update error status: ${(updateErr as Error).message}`,
						);
					}
				}
				return {
					success: false,
					message: errorMessage,
					originalRows: 0,
					jsonRows: 0,
					matchedRows: 0,
					chatgptPrompt: null,
					columnIndexes: null,
				};
			}

			console.log(`\x1b[36m📖 Step 2: Reading CSV content...\x1b[0m`);
			const csvContent = await fs.readFile(csvPath, 'utf8');
			console.log(`\x1b[32m✓ CSV content read: ${csvContent.length} bytes\x1b[0m`);
			// Попытка строгого сопоставления по заголовкам CSV-превью (с поддержкой алиасов)
			const normalizeLabel = (s: string): string => {
				return s
					.toLowerCase()
					.replace(/\u00a0/gi, ' ')
					.replace(/\s+/g, ' ')
					.replace(/\s*([.,;:])\s*$/g, '$1')
					.replace(/[.;:,]+$/g, '')
					.trim();
			};
			const headerLine = csvContent.split(/\r?\n/).find(l => l.trim() !== '') ?? '';
			// CSV уже содержит равномерно распределённые 100 строк из createPreviewCsv
			const sampledCsvForGpt = csvContent;
			const headerCells = headerLine
				.split(';')
				.map(c => normalizeLabel(c.replace(/^["'\s]+|["'\s]+$/g, '')));
			let indexes: ColumnIndexes;
			let usedChatGpt = false;
			let chatgptPrompt: string | null = null;
			let chatgptAttempts = 0;

			// Если в прайслисте задан маппинг колонок (номера с 1) — используем его
			const mapping = uploadEntity.pricelist?.uploadMapping;
			const hasValidMapping =
				mapping &&
				Array.isArray(mapping) &&
				mapping.length >= 5 &&
				mapping.every(
					(v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 1,
				);

			if (hasValidMapping) {
				// В форме номера колонок заданы с 1, в коде индексы с 0
				indexes = {
					article: (mapping[0] as number) - 1,
					brand: (mapping[1] as number) - 1,
					name: (mapping[2] as number) - 1,
					price: (mapping[3] as number) - 1,
					qty: (mapping[4] as number) - 1,
				};
				this.logger.log(
					`Using pricelist uploadMapping for ${finalName}: ` +
						`article=${indexes.article}, brand=${indexes.brand}, name=${indexes.name}, qty=${indexes.qty}, price=${indexes.price}`,
				);
			} else if (headerCells.length === 5) {
				const headerMap = new Map<string, number>();
				for (let i = 0; i < headerCells.length; i += 1) headerMap.set(headerCells[i], i);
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
					indexes = {
						article: articleIdx,
						brand: brandIdx,
						name: nameIdx,
						qty: qtyIdx,
						price: priceIdx,
					};
					this.logger.log(
						`Strict header aliases match used for ${finalName}: ` +
							`article=${indexes.article}, brand=${indexes.brand}, name=${indexes.name}, qty=${indexes.qty}, price=${indexes.price}`,
					);
				} else {
					chatgptAttempts++;
					const result =
						await this.chatGptColumnDetectorService.detectIndexes(sampledCsvForGpt);
					indexes = result.indexes;
					chatgptPrompt = result.prompt ?? null;
					usedChatGpt = true;
				}
			} else {
				chatgptAttempts++;
				const result =
					await this.chatGptColumnDetectorService.detectIndexes(sampledCsvForGpt);
				indexes = result.indexes;
				chatgptPrompt = result.prompt ?? null;
				usedChatGpt = true;
			}

			console.log(`\x1b[36m📚 Step 3: Reading all rows from file...\x1b[0m`);
			const rows = await this.nasFilePreviewService.readAllRows(filePath);
			console.log(`\x1b[32m✓ Read ${rows.length} rows from file\x1b[0m`);
			// Количество строк в исходном файле (включая все строки)
			const originalRowsCount = rows.length;
			// Оставляем только непустые строки для обработки
			const nonEmptyAll = rows.filter(
				r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''),
			);
			// Удаляем первую непустую строку (заголовок)
			const dataRows = nonEmptyAll.length > 0 ? nonEmptyAll.slice(1) : [];

			// Диагностика количества строк
			this.logger.debug(
				`File ${finalName}: total=${originalRowsCount}, nonEmpty=${nonEmptyAll.length}, data=${dataRows.length}`,
			);

			const toNumber = (val: unknown): number => {
				const s = String(val ?? '0')
					.replace(/[\s\u00A0]/g, '') // убираем пробелы
					.replace(/,(\d{3})/g, '$1') // убираем запятые как разделители тысяч (1,000 -> 1000)
					.replace(',', '.'); // заменяем оставшуюся запятую на точку для десятичных
				const n = Number(s);
				return Number.isFinite(n) ? n : 0;
			};

			// Фильтрация: требуем полный набор полей (article, brand, name, qty, price)
			const nonEmptyRows = dataRows.filter(r =>
				[indexes.article, indexes.brand, indexes.name, indexes.qty, indexes.price].every(
					i => String(r[i] ?? '').trim() !== '',
				),
			);

			const validRowsStrict = nonEmptyRows.filter(
				r => parseQuantity(String(r[indexes.qty])) > 0 && toNumber(r[indexes.price]) > 0,
			);

			const validRows = validRowsStrict;

			// Диагностика фильтрации
			this.logger.log(
				`File ${finalName}: original=${originalRowsCount}, data=${dataRows.length}, nonEmpty=${nonEmptyRows.length}, valid=${validRows.length}`,
			);

			if (validRows.length === 0) {
				this.logger.warn(
					`No valid rows (strict) for ${finalName} (original=${originalRowsCount})`,
				);
			}

			const mapped = validRows.map(r => ({
				brand_code: this.normalizeBrand(String(r[indexes.brand]).trim()),
				oem_code: this.normalizeOem(String(r[indexes.article]).trim()),
				qty: parseQuantity(String(r[indexes.qty])),
				price: toNumber(r[indexes.price]),
				name: String(r[indexes.name]).trim(),
			}));

			// Для JSON-превью сохраняем ключевые поля, которые проверяет chatgpt
			const jsonMapped = validRows.map(r => ({
				article: String(r[indexes.article]).trim(),
				brand: String(r[indexes.brand]).trim(),
				name: String(r[indexes.name]).trim(),
				qty: parseQuantity(String(r[indexes.qty])),
				price: toNumber(r[indexes.price]),
			}));

			// Если после строгой фильтрации ничего не осталось — добавим диагностику
			if (jsonMapped.length === 0) {
				const sample = dataRows[0] ?? [];
				this.logger.warn(
					`No valid rows (strict+qty/price>0). Indexes: article=${indexes.article}, brand=${indexes.brand}, name=${indexes.name}, qty=${indexes.qty}, price=${indexes.price}. Sample: article='${String(sample[indexes.article] ?? '').trim()}', brand='${String(sample[indexes.brand] ?? '').trim()}', name='${String(sample[indexes.name] ?? '').trim()}', qty='${String(sample[indexes.qty] ?? '').trim()}', price='${String(sample[indexes.price] ?? '').trim()}'`,
				);
			}

			// Сохраняем JSON в <FOLDER_NAS>/uploads/pricelist_uploads/json/<original>.json
			try {
				const baseDir = pathIsAbsolute(this.coreConfig.folderNas)
					? this.coreConfig.folderNas
					: pathResolve(process.cwd(), this.coreConfig.folderNas);
				const jsonDir = pathJoin(baseDir, this.coreConfig.jsonDir);
				await fs.mkdir(jsonDir, { recursive: true });
				const baseNoExt = finalName.slice(
					0,
					finalName.length - pathExtname(finalName).length,
				);
				const jsonPath = pathJoin(jsonDir, `${baseNoExt}.json`);
				await fs.writeFile(jsonPath, JSON.stringify(jsonMapped), 'utf8');
			} catch (e) {
				console.log(e);
			}

			// uploadEntity уже загружен выше (строка 292-303)

			if (!uploadEntity) {
				console.log(`\x1b[31m\x1b[1m========================================\x1b[0m`);
				console.log(
					`\x1b[31m\x1b[1m[PROCESS_FILE] ❌ PriceListUpload with id ${uploadId} NOT FOUND\x1b[0m`,
				);
				console.log(`\x1b[31m\x1b[1m========================================\x1b[0m`);
				return {
					success: false,
					message: `PriceListUpload with id ${uploadId} not found`,
					originalRows: originalRowsCount,
					jsonRows: jsonMapped.length,
					matchedRows: 0,
					chatgptPrompt,
					columnIndexes: indexes,
				};
			}

			console.log(`\x1b[32m\x1b[1m========================================\x1b[0m`);
			console.log(
				`\x1b[32m\x1b[1m[PROCESS_FILE] ✅ Found uploadEntity: id=${uploadEntity.id}\x1b[0m`,
			);
			console.log(`\x1b[32m\x1b[1m  filename: ${uploadEntity.filename}\x1b[0m`);
			console.log(`\x1b[32m\x1b[1m  pricelistId: ${uploadEntity.pricelist?.id}\x1b[0m`);
			console.log(`\x1b[32m\x1b[1m========================================\x1b[0m`);

			// Обновляем запись данными из файла (используем nativeUpdate для гарантии)
			uploadEntity.originalRowNumber = originalRowsCount;
			uploadEntity.validRows = jsonMapped.length;

			try {
				await this.em.nativeUpdate(
					PriceListUploadEntity,
					{ id: uploadEntity.id },
					{
						originalRowNumber: originalRowsCount,
						validRows: jsonMapped.length,
					},
				);
				console.log(
					`\x1b[36m\x1b[1m[PROCESS_FILE] 📝 Updated uploadEntity metadata (originalRows=${originalRowsCount}, validRows=${jsonMapped.length})\x1b[0m`,
				);

				let matchedRows = 0;

				// Строим SQL CASE для вычисления price_with_markup на основе формул прайс-листа
				let priceMarkupCase = 'null';
				if (
					uploadEntity.pricelist?.autoLoadingFormulas &&
					uploadEntity.pricelist.autoLoadingFormulas.length > 0
				) {
					const caseStatements: string[] = [];
					for (const formula of uploadEntity.pricelist.autoLoadingFormulas) {
						const parsed = this.parsePriceFormula(formula);
						if (parsed) {
							// Валидация формулы для защиты от SQL-инъекций
							if (!this.validateFormulaSafety(parsed.condition)) {
								this.logger.warn(`Skipping potentially unsafe formula: ${formula}`);
								continue;
							}
							// Преобразуем условие для SQL (заменяем price на b.price, т.к. используем FROM batch b)
							const sqlCondition = parsed.condition
								.replace(/price/g, 'b.price')
								.replace(/&&/g, ' AND ');
							caseStatements.push(
								`WHEN ${sqlCondition} THEN round(b.price * ${parsed.multiplier})`,
							);
						}
					}
					if (caseStatements.length > 0) {
						priceMarkupCase = `CASE ${caseStatements.join(' ')} ELSE null END`;
					}
				}

				console.log(
					`\x1b[36m📊 Preparing SQL INSERT for ${mapped.length} records...\x1b[0m`,
				);

				// SQL-запрос (точная копия старой рабочей версии)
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

				if (mapped.length > 0) {
					console.log(
						`\x1b[33m\x1b[1m⏳ Starting INSERT of ${mapped.length} records (single query, EXACT old version)...\x1b[0m`,
					);

					const insertStartTime = Date.now();
					const jsonString = JSON.stringify(mapped);
					const jsonSizeMB = (jsonString.length / 1024 / 1024).toFixed(2);

					console.log(
						`\x1b[36m📦 JSON size: ${jsonSizeMB} MB - sending to database...\x1b[0m`,
					);

					const inserted = (await this.em
						.getConnection()
						.execute(insertSql, [jsonString])) as Array<{
						id: number;
						price: number;
					}>;
					const insertDuration = Date.now() - insertStartTime;

					matchedRows = inserted.length;

					console.log(
						`\x1b[32m\x1b[1m✓ INSERT completed: ${matchedRows}/${mapped.length} records in ${(insertDuration / 1000).toFixed(1)}s\x1b[0m`,
					);
				} else {
					console.log(`\x1b[33m⚠️  No records to insert (mapped.length = 0)\x1b[0m`);
				}

				// Если совпадений 0 и индексы пришли от ChatGPT — сделаем до 4 дополнительных попыток
				// Выполняем повторные попытки только если есть данные для вставки
				if (matchedRows === 0 && usedChatGpt && mapped.length > 0) {
					const previous: ColumnIndexes[] = [indexes];
					const maxRetries = Math.min(4, 5 - chatgptAttempts); // Ограничиваем общее количество попыток

					for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
						try {
							chatgptAttempts++;
							this.logger.debug(
								`ChatGPT retry attempt ${attempt}/${maxRetries} for ${finalName}`,
							);

							const result = await this.chatGptColumnDetectorService.detectIndexes(
								sampledCsvForGpt,
								previous,
							);
							const nextIndexes = result.indexes;
							previous.push(nextIndexes);

							const remapped = validRows.map(r => ({
								brand_code: this.normalizeBrand(
									String(r[nextIndexes.brand]).trim(),
								),
								oem_code: this.normalizeOem(String(r[nextIndexes.article]).trim()),
								qty: toNumber(r[nextIndexes.qty]),
								price: toNumber(r[nextIndexes.price]),
								name: String(r[nextIndexes.name]).trim(),
							}));

							if (remapped.length === 0) continue;

							// Используем тот же SQL для retry
							const retryResult = await this.em
								.getConnection()
								.execute(insertSql, [JSON.stringify(remapped)]);
							matchedRows = retryResult.rowCount ?? 0;

							if (matchedRows > 0) {
								indexes = nextIndexes;
								this.logger.log(
									`ChatGPT retry success on attempt ${attempt} for ${finalName}: ${matchedRows} matches`,
								);

								// updatePriceWithMarkup не нужен - price_with_markup вычисляется в SQL

								break;
							}
						} catch (retryError) {
							this.logger.warn(
								`ChatGPT retry attempt ${attempt} failed for ${finalName}: ${(retryError as Error).message}`,
							);
							// Продолжаем с следующей попыткой
						}
					}
				}

				// Устанавливаем chatgptAttempts после выполнения всех попыток
				const finalChatgptAttempts = usedChatGpt ? chatgptAttempts : null;

				// Если были валидные строки для загрузки, но ничего не сопоставилось — это ошибка
				const noMatchesError =
					jsonMapped.length > 0 && matchedRows === 0
						? `Не найдено совпадений товаров: 0 из ${jsonMapped.length} строк загружено`
						: null;

				if (uploadEntity) {
					try {
						if (noMatchesError) {
							this.logger.warn(
								`Updating status to FAILED for uploadEntity id: ${uploadEntity.id}: ${noMatchesError}`,
							);
							await this.em.nativeUpdate(
								PriceListUploadEntity,
								{ id: uploadEntity.id },
								{
									status: PriceListUploadStatus.FAILED,
									errorMessage: noMatchesError,
									chatgptAttempts: finalChatgptAttempts,
								},
							);
						} else {
							this.logger.log(
								`Updating status to SUCCESS for uploadEntity id: ${uploadEntity.id}, chatgptAttempts: ${finalChatgptAttempts}`,
							);
							await this.em.nativeUpdate(
								PriceListUploadEntity,
								{ id: uploadEntity.id },
								{
									status: PriceListUploadStatus.SUCCESS,
									chatgptAttempts: finalChatgptAttempts,
								},
							);
						}
					} catch (updateErr) {
						this.logger.error(
							`Failed to update status: ${(updateErr as Error).message}`,
							(updateErr as Error).stack,
						);
					}
				} else {
					this.logger.warn('uploadEntity is null, cannot update status');
				}

				return {
					success: !noMatchesError,
					message: noMatchesError ?? 'File processed successfully',
					originalRows: originalRowsCount,
					jsonRows: jsonMapped.length,
					matchedRows,
					chatgptPrompt,
					columnIndexes: indexes,
				};
			} catch (saveErr) {
				const errorMessage = (saveErr as Error).message || String(saveErr);
				this.logger.error(`Save email upload failed for ${finalName}: ${errorMessage}`);

				// Обновляем статус на FAILED при ошибке
				if (uploadEntity) {
					try {
						this.logger.log(
							`Updating status to FAILED for uploadEntity id: ${uploadEntity.id}`,
						);

						// Используем nativeUpdate для гарантированного обновления
						const updateResult = await this.em.nativeUpdate(
							PriceListUploadEntity,
							{ id: uploadEntity.id },
							{
								status: PriceListUploadStatus.FAILED,
								errorMessage:
									errorMessage.length > 5000
										? errorMessage.slice(0, 5000)
										: errorMessage,
							},
						);

						this.logger.log(
							`Status updated to FAILED for uploadEntity id: ${uploadEntity.id}, affected rows: ${updateResult}`,
						);
					} catch (updateErr) {
						this.logger.error(
							`Failed to update status to FAILED: ${(updateErr as Error).message}`,
						);
					}
				} else {
					this.logger.warn('uploadEntity is null, cannot update status to FAILED');
				}

				return {
					success: false,
					message: `Save failed: ${(saveErr as Error).message}`,
					originalRows: originalRowsCount,
					jsonRows: jsonMapped.length,
					matchedRows: 0,
					chatgptPrompt,
					columnIndexes: indexes,
				};
			}
		} catch (e) {
			const msg = (e as Error)?.message ?? String(e);
			this.logger.debug?.(
				`Processing failed for ${finalName}: ${msg.length > 500 ? msg.slice(0, 500) + '…' : msg}`,
			);

			// Обновляем статус на FAILED и сохраняем ошибку в БД
			if (passedUploadEntity) {
				try {
					const errorMessage = msg.length > 5000 ? msg.slice(0, 5000) : msg;
					await this.em.nativeUpdate(
						PriceListUploadEntity,
						{ id: passedUploadEntity.id },
						{
							status: PriceListUploadStatus.FAILED,
							errorMessage,
						},
					);
				} catch (updateErr) {
					this.logger.error(
						`Failed to update error status: ${(updateErr as Error).message}`,
					);
				}
			}

			return {
				success: false,
				message: `Processing failed: ${msg}`,
				originalRows: 0,
				jsonRows: 0,
				matchedRows: 0,
				chatgptPrompt: null,
				columnIndexes: null,
			};
		}
	}
}
