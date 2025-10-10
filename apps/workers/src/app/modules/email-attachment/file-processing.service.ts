import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { CreateRequestContext } from '@mikro-orm/postgresql';
import { promises as fs } from 'node:fs';
import {
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
	basename as pathBasename,
	extname as pathExtname,
} from 'path';

import {
	PriceListUploadStatus,
	PriceListUploadEntity,
	PriceListEntity,
	calculateEmailUploadPriceWithMarkup,
	parseQuantity,
	UserEntity,
} from '@ets/service';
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
	filePath: string;
	priceListId: number;
	userId?: number | null;
	fromAddress?: string;
	jobId?: string;
}

@Injectable()
export class FileProcessingService {
	private readonly logger = new Logger(FileProcessingService.name);

	constructor(
		private readonly nasFilePreviewService: NasFilePreviewService,
		private readonly chatGptColumnDetectorService: ChatGptColumnDetectorService,
		private readonly em: EntityManager,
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
	 * Создает PriceListUploadEntity и связывает с прайслистом и пользователем
	 */
	private async createPriceListUploadWithPriceListAndUser(
		priceListId: number,
		userId: number | null,
		fromAddress: string,
		finalName: string,
		originalRowsCount: number,
		jsonMapped: any[],
		jobId: string | undefined,
	): Promise<PriceListUploadEntity | null> {
		try {
			// Ищем прайслист
			const priceList = await this.em.findOne(PriceListEntity, {
				id: priceListId,
			});

			if (!priceList) {
				this.logger.debug(`No price list found with id: ${priceListId}`);
				return null;
			}

			// Ищем пользователя если указан
			let user: UserEntity | null = null;
			if (userId) {
				user = await this.em.findOne(UserEntity, { id: userId });
			}

			this.logger.log(
				`Found price list: ${priceList.id} (${priceList.name}) for user: ${userId}`,
			);

			// Создаем PriceListUploadEntity
			const uploadEntity = new PriceListUploadEntity();
			uploadEntity.originalRowNumber = originalRowsCount;
			uploadEntity.fromAddress = fromAddress;
			uploadEntity.filename = finalName;
			uploadEntity.status = PriceListUploadStatus.PROCESSING;
			uploadEntity.jobId = jobId ?? null;
			uploadEntity.validRows = jsonMapped.length;
			uploadEntity.pricelist = priceList;
			uploadEntity.user = user;

			await this.em.persistAndFlush(uploadEntity);
			this.logger.log(
				`Created PriceListUploadEntity with id: ${uploadEntity.id}, status: ${uploadEntity.status}`,
			);
			return uploadEntity;
		} catch (error) {
			this.logger.error(`Error creating price list upload with price list: ${error}`);
			return null;
		}
	}

	/**
	 * Парсит формулу прайс-листа в объект с условием и множителем
	 * @param formula - строка формулы вида "price<8000&&price*1.15"
	 * @returns объект с условием и множителем или null если формула невалидна
	 */
	private parsePriceFormula(formula: string): { condition: string; multiplier: number } | null {
		try {
			const cleanFormula = formula.trim();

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

	/**
	 * Обновляет поле priceWithMarkup для вставленных записей на основе формул прайс-листа
	 * @deprecated Теперь price_with_markup вычисляется сразу при INSERT
	 */
	private async updatePriceWithMarkup(
		inserted: Array<{ id: number; price: number }>,
		pricelist: PriceListEntity,
	): Promise<void> {
		try {
			const startTime = Date.now();

			// Вычисляем priceWithMarkup для всех записей
			const updates: Array<{ id: number; priceWithMarkup: number }> = [];
			for (const record of inserted) {
				const priceWithMarkup = calculateEmailUploadPriceWithMarkup(
					record.price,
					pricelist,
				);
				if (priceWithMarkup !== null) {
					updates.push({
						id: record.id,
						priceWithMarkup,
					});
				}
			}

			if (updates.length === 0) {
				this.logger.warn(`[PRICE_UPDATE] No records to update (all prices are null)`);
				return;
			}

			// Разбиваем на батчи для больших объемов
			const BATCH_SIZE = 1000;
			let totalUpdated = 0;

			for (let offset = 0; offset < updates.length; offset += BATCH_SIZE) {
				const batch = updates.slice(offset, offset + BATCH_SIZE);

				// Формируем VALUES для UPDATE
				const values = batch
					.map(item => `(${item.id}, ${item.priceWithMarkup})`)
					.join(', ');

				const sql = `
				UPDATE public.price_list_upload_product AS e
				SET price_with_markup = v.new_price
				FROM (VALUES ${values}) AS v(id, new_price)
				WHERE e.id = v.id
			`;

				const result = await this.em.getConnection().execute(sql);
				const batchUpdated = result.affectedRows || 0;
				totalUpdated += batchUpdated;

				this.logger.debug(
					`[PRICE_UPDATE] Batch ${Math.floor(offset / BATCH_SIZE) + 1}: updated ${batchUpdated}/${batch.length} records`,
				);
			}

			const duration = Date.now() - startTime;

			if (totalUpdated === 0) {
				this.logger.error(
					`[PRICE_UPDATE] ❌ FAILED! 0 rows updated out of ${updates.length} (${duration}ms)`,
				);
			} else if (totalUpdated < updates.length) {
				this.logger.warn(
					`[PRICE_UPDATE] ⚠️ PARTIAL! Updated ${totalUpdated}/${updates.length} records (${duration}ms)`,
				);
			} else {
				this.logger.log(
					`[PRICE_UPDATE] ✅ SUCCESS! Updated ${totalUpdated} records (${duration}ms)`,
				);
			}
		} catch (error) {
			this.logger.error(`Error updating priceWithMarkup: ${error}`);
		}
	}

	@CreateRequestContext()
	async processFile(options: FileProcessingOptions): Promise<FileProcessingResult> {
		const { filePath, priceListId, userId, fromAddress, jobId } = options;
		const finalName = pathBasename(filePath);

		this.logger.warn(
			`🚀🚀🚀 [NEW VERSION] Processing file: ${finalName}, priceListId: ${priceListId}, userId: ${userId}`,
		);

		try {
			// Создаем CSV превью
			let csvPath = '';
			try {
				const uidTag = userId != null ? String(userId).trim() : '';
				csvPath = await this.nasFilePreviewService.createPreviewCsv(filePath, uidTag);
			} catch (e) {
				this.logger.debug?.(
					`CSV preview skipped/failed for ${finalName}: ${(e as Error).message}`,
				);
			}

			if (!csvPath) {
				return {
					success: false,
					message: 'Failed to create CSV preview',
					originalRows: 0,
					jsonRows: 0,
					matchedRows: 0,
					chatgptPrompt: null,
					columnIndexes: null,
				};
			}

			const csvContent = await fs.readFile(csvPath, 'utf8');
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

			if (headerCells.length === 5) {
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

			const rows = await this.nasFilePreviewService.readAllRows(filePath);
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

			// Сохраняем JSON в <FOLDER_NAS>/json/<original>.json
			try {
				const baseDir = pathIsAbsolute(process.env.FOLDER_NAS || '')
					? process.env.FOLDER_NAS
					: pathResolve(process.cwd(), process.env.FOLDER_NAS || '');
				const jsonDir = pathJoin(baseDir, 'json');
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

			let uploadEntity: PriceListUploadEntity | null = null;
			try {
				// Создаем PriceListUploadEntity и связываем с прайслистом и пользователем
				uploadEntity = await this.createPriceListUploadWithPriceListAndUser(
					priceListId,
					userId,
					fromAddress || `Manual upload by user ${userId}`,
					finalName,
					originalRowsCount,
					jsonMapped,
					jobId,
				);

				if (!uploadEntity) {
					this.logger.debug(
						`Skipping file ${finalName} - no price list found with id: ${priceListId}`,
					);
					return {
						success: false,
						message: `No price list found with id: ${priceListId}`,
						originalRows: originalRowsCount,
						jsonRows: jsonMapped.length,
						matchedRows: 0,
						chatgptPrompt,
						columnIndexes: indexes,
					};
				}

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
							// Преобразуем условие для SQL (заменяем price на b.price)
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

				// SQL-запрос для вставки данных в price_list_upload_product с вычислением price_with_markup
				const insertSql = `
			with payload as (
				select t.brand_code, t.oem_code, t.qty, t.price, t.name
				from json_to_recordset(?::json) as t(
					brand_code text, oem_code text, qty numeric, price numeric, name text
				)
			),
			batch as (
				select row_number() over () as idx, brand_code, oem_code, qty, price, name from payload
			)
			insert into public.price_list_upload_product (qty, price, price_with_markup, name, price_list_upload_id, product_id)
			select distinct on (b.idx)
				coalesce(floor(b.qty), 0)::bigint,
				coalesce(b.price, 0::numeric),
				${priceMarkupCase}, -- price_with_markup вычисляется сразу!
				b.name,
				${uploadEntity.id},
				p.id
			from batch b
			left join prdt.brand br on upper(trim(br.code)) = upper(trim(b.brand_code))
			left join prdt.brand brm on brm.id = coalesce(br.main_id, br.id)
			left join prdt.product p on (p.brand_id = brm.id or p.brand_id = br.id)
				and regexp_replace(upper(p.oem), '[^0-9A-ZА-ЯЁ]', '', 'g') = b.oem_code
			where p.id is not null
			order by b.idx, p.id
			returning id, price`;

				if (mapped.length > 0) {
					const insertStartTime = Date.now();
					const inserted = (await this.em
						.getConnection()
						.execute(insertSql, [JSON.stringify(mapped)])) as Array<{
						id: number;
						price: number;
					}>;
					matchedRows = inserted.length;
					const insertDuration = Date.now() - insertStartTime;

					this.logger.log(
						`[INSERT + PRICE_MARKUP] Inserted ${matchedRows} records with calculated price_with_markup (${insertDuration}ms)`,
					);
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

							const insertedRetry = (await this.em
								.getConnection()
								.execute(insertSql, [JSON.stringify(remapped)])) as Array<{
								id: number;
								price: number;
							}>;
							matchedRows = insertedRetry.length;

							if (matchedRows > 0) {
								indexes = nextIndexes;
								this.logger.log(
									`ChatGPT retry success on attempt ${attempt} for ${finalName}: ${matchedRows} matches`,
								);

								// ВАЖНО: Обновляем priceWithMarkup для записей из retry
								if (uploadEntity.pricelist) {
									await this.updatePriceWithMarkup(
										insertedRetry,
										uploadEntity.pricelist,
									);
								}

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

				// Обновляем статус на SUCCESS после успешной обработки
				if (uploadEntity) {
					try {
						this.logger.log(
							`Updating status to SUCCESS for uploadEntity id: ${uploadEntity.id}, current status: ${uploadEntity.status}, chatgptAttempts: ${finalChatgptAttempts}`,
						);

						// Используем nativeUpdate для гарантированного обновления
						const updateResult = await this.em.nativeUpdate(
							'public.price_list_upload',
							{ id: uploadEntity.id },
							{
								status: PriceListUploadStatus.SUCCESS,
								chatgpt_attempts: finalChatgptAttempts,
							},
						);

						this.logger.log(
							`Status updated to SUCCESS for uploadEntity id: ${uploadEntity.id}, affected rows: ${updateResult}`,
						);
					} catch (updateErr) {
						this.logger.error(
							`Failed to update status to SUCCESS: ${(updateErr as Error).message}`,
							(updateErr as Error).stack,
						);
					}
				} else {
					this.logger.warn('uploadEntity is null, cannot update status to SUCCESS');
				}

				return {
					success: true,
					message: 'File processed successfully',
					originalRows: originalRowsCount,
					jsonRows: jsonMapped.length,
					matchedRows,
					chatgptPrompt,
					columnIndexes: indexes,
				};
			} catch (saveErr) {
				this.logger.error(
					`Save email upload failed for ${finalName}: ${(saveErr as Error).message}`,
				);

				// Обновляем статус на FAILED при ошибке
				if (uploadEntity) {
					try {
						this.logger.log(
							`Updating status to FAILED for uploadEntity id: ${uploadEntity.id}`,
						);

						// Используем nativeUpdate для гарантированного обновления
						const updateResult = await this.em.nativeUpdate(
							'public.price_list_upload',
							{ id: uploadEntity.id },
							{ status: PriceListUploadStatus.FAILED },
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
