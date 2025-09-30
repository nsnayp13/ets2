import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import { promises as fs } from 'node:fs';
import { EntityManager } from '@mikro-orm/core';
import {
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
	basename as pathBasename,
	extname as pathExtname,
} from 'path';

import { ChatGptColumnDetectorService, ColumnIndexes } from './chatgpt-column-detector.service';
import { randomUUID } from 'crypto';
import { CreateRequestContext } from '@mikro-orm/postgresql';
import {
	EmailUploadStatus,
	EmailUploadInformationEntity,
	PriceListEntity,
	calculateEmailUploadPriceWithMarkup,
	parseQuantity,
} from '@ets/service';
import { NasFilePreviewService } from './nas-file-preview.service';

type AttachmentDto = {
	filename: string;
	content: string; // base64
	contentType: string;
};

type AttachmentPathDto = {
	relativePath: string;
	originalFilename: string;
	contentType?: string;
};

@Processor(BULL_QUEUES.EMAIL_ATTACHMENTS)
export class EmailAttachmentProcessor extends WorkerHost {
	private readonly logger = new Logger(EmailAttachmentProcessor.name);
	private currentJob: Job | null = null;

	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly nasFilePreviewService: NasFilePreviewService,
		private readonly chatGptColumnDetectorService: ChatGptColumnDetectorService,
		private readonly em: EntityManager,
	) {
		super();
	}

	private normalizeBrand(value: unknown): string {
		return String(value ?? '')
			.trim()
			.toUpperCase();
	}

	/**
	 * Создает EmailUploadInformationEntity и связывает с прайслистом в одном запросе
	 * @param fromString - строка "From" из email (может содержать имя и адрес)
	 * @param finalName - имя файла
	 * @param originalRowsCount - количество строк в оригинальном файле
	 * @param jsonMapped - количество обработанных строк
	 * @param jobId - ID задачи
	 * @returns созданная сущность или null, если прайслист не найден
	 */
	private async createEmailUploadInfoWithPriceList(
		fromString: string,
		finalName: string,
		originalRowsCount: number,
		jsonMapped: any[],
		jobId: string | undefined,
	): Promise<EmailUploadInformationEntity | null> {
		try {
			// Извлекаем чистый email адрес для поиска прайслиста
			const emailAddress = this.extractEmailAddress(fromString);

			// Ищем прайслист по извлеченному email адресу
			const priceList = await this.em.findOne(PriceListEntity, {
				autoLoadingEnabled: true,
				autoLoadingEmail: emailAddress,
			});

			if (!priceList) {
				this.logger.debug(
					`No price list found for auto loading with email: ${emailAddress}`,
				);
				return null;
			}

			this.logger.log(
				`Found price list for auto loading: ${priceList.id} (${priceList.name}) for email: ${emailAddress}`,
			);

			// Создаем EmailUploadInformationEntity с оригинальной строкой from
			const infoEntity = new EmailUploadInformationEntity();
			infoEntity.originalRowNumber = originalRowsCount;
			infoEntity.fromAddress = fromString; // Сохраняем оригинальную строку
			infoEntity.filename = finalName;
			infoEntity.status = EmailUploadStatus.PROCESSING;
			infoEntity.jobId = this.currentJob?.id?.toString() ?? jobId ?? null;
			infoEntity.validRows = jsonMapped.length;
			infoEntity.pricelist = priceList;

			await this.em.persistAndFlush(infoEntity);
			return infoEntity;
		} catch (error) {
			this.logger.error(`Error creating email upload info with price list: ${error}`);
			return null;
		}
	}

	private normalizeOem(value: unknown): string {
		// Разрешаем только цифры и буквы латиницы/кириллицы, остальное удаляем
		return String(value ?? '')
			.toUpperCase()
			.replace(/[^0-9A-ZА-ЯЁ]/g, '');
	}

	/**
	 * Извлекает email адрес из строки "From" email
	 * @param fromString - строка вида "Имя Фамилия" <email@example.com> или просто email@example.com
	 * @returns чистый email адрес
	 */
	private extractEmailAddress(fromString: string): string {
		if (!fromString) return '';

		// Убираем лишние пробелы
		const trimmed = fromString.trim();

		// Ищем email в угловых скобках: "Имя" <email@example.com>
		const angleBracketMatch = trimmed.match(/<([^>]+)>/);
		if (angleBracketMatch) {
			return angleBracketMatch[1].trim();
		}

		// Ищем email адрес в строке (простой regex для email)
		const emailMatch = trimmed.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
		if (emailMatch) {
			return emailMatch[1].trim();
		}

		// Если ничего не найдено, возвращаем исходную строку
		return trimmed;
	}

	/**
	 * Обновляет поле priceWithMarkup для вставленных записей на основе формул прайс-листа
	 * @param inserted - массив вставленных записей с id и price
	 * @param pricelist - прайс-лист с формулами
	 */
	private async updatePriceWithMarkup(
		inserted: Array<{ id: number; price: number }>,
		pricelist: PriceListEntity,
	): Promise<void> {
		try {
			// Вычисляем priceWithMarkup для каждой записи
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

			// Выполняем batch update для всех записей с вычисленными наценками
			if (updates.length > 0) {
				const updatePromises = updates.map(update =>
					this.em.nativeUpdate(
						'public.email_upload',
						{ id: update.id },
						{ price_with_markup: update.priceWithMarkup },
					),
				);

				await Promise.all(updatePromises);

				this.logger.log(
					`Updated priceWithMarkup for ${updates.length} records in email upload`,
				);
			}
		} catch (error) {
			this.logger.error(`Error updating priceWithMarkup: ${error}`);
		}
	}

	@CreateRequestContext()
	private async processOneFile(
		absFilePath: string,
		baseFolder: string,
		relDir: string,
		baseDir: string,
		uid: number | undefined,
		email: string,
		jobId: string | undefined,
		uploaded: string[],
		results: {
			email: string;
			filepath: string;
			columnIndexes: ColumnIndexes;
			originalRows: number;
			jsonRows: number;
			matchedRows: number;
			chatgptPrompt?: string | null;
		}[],
	): Promise<void> {
		const finalName = pathBasename(absFilePath);

		let csvPath = '';
		try {
			const uidTag = uid != null ? String(uid).trim() : '';
			csvPath = await this.nasFilePreviewService.createPreviewCsv(absFilePath, uidTag);
		} catch (e) {
			this.logger.debug?.(
				`CSV preview skipped/failed for ${finalName}: ${(e as Error).message}`,
			);
		}

		uploaded.push(pathJoin(baseFolder, relDir, finalName));

		if (!csvPath) return;

		try {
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
					], // иногда встречаются колонки 'код' и 'номер' в одном файле (без артикула). Так же встречается 'код' и 'артикул' в одном файле
					brand: ['бренд', 'производитель', 'номенклатура.производитель', 'изготовитель'], // "марка" - не используем иногда она есть вместе с брендом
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

			const rows = await this.nasFilePreviewService.readAllRows(absFilePath);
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

			let infoEntity: EmailUploadInformationEntity | null = null;
			try {
				// Создаем EmailUploadInformationEntity и связываем с прайслистом в одном запросе
				infoEntity = await this.createEmailUploadInfoWithPriceList(
					email, // это data.from из job
					finalName,
					originalRowsCount,
					jsonMapped,
					jobId,
				);

				if (!infoEntity) {
					const extractedEmail = this.extractEmailAddress(email);
					this.logger.debug(
						`Skipping file ${finalName} - no price list with auto loading enabled for email: ${extractedEmail}`,
					);
					return;
				}

				let matchedRows = 0;

				// SQL-запрос для вставки данных в email_upload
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
				insert into public.email_upload (qty, price, price_with_markup, name, email_upload_information_id, product_id)
				select distinct on (b.idx)
					coalesce(floor(b.qty), 0)::bigint,
					coalesce(b.price, 0::numeric),
					null, -- price_with_markup будет заполнено позже
					b.name,
					${infoEntity.id},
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
					const inserted = (await this.em
						.getConnection()
						.execute(insertSql, [JSON.stringify(mapped)])) as Array<{
						id: number;
						price: number;
					}>;
					matchedRows = inserted.length;

					// Вычисляем и обновляем priceWithMarkup для вставленных записей
					if (inserted.length > 0 && infoEntity.pricelist) {
						await this.updatePriceWithMarkup(inserted, infoEntity.pricelist);
					}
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
								product_id: number | null;
							}>;
							matchedRows = insertedRetry.filter(r => r.product_id != null).length;
							if (matchedRows > 0) {
								indexes = nextIndexes;
								this.logger.log(
									`ChatGPT retry success on attempt ${attempt} for ${finalName}: ${matchedRows} matches`,
								);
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
				infoEntity.chatgptAttempts = usedChatGpt ? chatgptAttempts : null;

				results.push({
					email,
					filepath: absFilePath,
					columnIndexes: indexes,
					originalRows: originalRowsCount,
					jsonRows: jsonMapped.length,
					matchedRows,
					chatgptPrompt,
				});

				// Обновляем статус на SUCCESS после успешной обработки
				if (infoEntity) {
					infoEntity.status = EmailUploadStatus.SUCCESS;
					await this.em.persistAndFlush(infoEntity);
				}
			} catch (saveErr) {
				this.logger.error(
					`Save email upload failed for ${finalName}: ${(saveErr as Error).message}`,
				);

				// Обновляем статус на FAILED при ошибке
				if (infoEntity) {
					try {
						infoEntity.status = EmailUploadStatus.FAILED;
						await this.em.persistAndFlush(infoEntity);
					} catch (updateErr) {
						this.logger.error(
							`Failed to update status to FAILED: ${(updateErr as Error).message}`,
						);
					}
				}
			}

			// CSV превью файлы больше не удаляются для отладки
			// try {
			// 	if (uid != null) {
			// 		const baseDir = pathIsAbsolute(this.coreConfig.folderNas)
			// 			? this.coreConfig.folderNas
			// 			: pathResolve(process.cwd(), this.coreConfig.folderNas);
			// 		const csvDir = pathJoin(baseDir, 'csv');
			// 		const files = await fs.readdir(csvDir);
			// 		const prefix = `${String(uid).trim()}_`;
			// 		const toDelete = files.filter(f => f.startsWith(prefix) && f.endsWith('.csv'));
			// 		await Promise.all(
			// 			toDelete.map(name =>
			// 				fs.unlink(pathJoin(csvDir, name)).catch(() => undefined),
			// 			),
			// 		);
			// 	}
			// } catch (e) {
			// 	console.log(e);
			// }
		} catch (e) {
			const msg = (e as Error)?.message ?? String(e);
			this.logger.debug?.(
				`Processing failed for ${finalName}: ${msg.length > 500 ? msg.slice(0, 500) + '…' : msg}`,
			);
		}
	}

	async process(
		job: Job<{
			from: string;
			uid?: number;
			attachments?: AttachmentDto[];
			attachmentPaths?: AttachmentPathDto[];
		}>,
	): Promise<any> {
		this.currentJob = job;
		this.logger.debug?.(
			`Job received id=${job.id} name=${job.name} attachments=${job.data.attachments?.length ?? 0} attachmentPaths=${job.data.attachmentPaths?.length ?? 0}`,
		);
		try {
			switch (job.name) {
				case BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE:
					return this.handleSave(job.data, job.id?.toString());
				default:
					throw new Error(`Unknown job: ${job.name}`);
			}
		} finally {
			this.currentJob = null;
		}
	}

	@CreateRequestContext()
	private async handleSave(
		data: {
			from: string;
			uid?: number;
			attachments?: AttachmentDto[];
			attachmentPaths?: AttachmentPathDto[];
		},
		jobId?: string,
	) {
		// Базовая директория: абсолютный FOLDER_NAS или относительный к process.cwd()
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);

		// Упрощённая структура: <FOLDER_NAS>/email_attachments (целевая)
		const relDir = 'email_attachments';
		const targetDir = pathJoin(baseDir, relDir);
		this.logger.log(`NAS path: baseDir=${baseDir} relDir=${relDir} targetDir=${targetDir}`);

		await fs.mkdir(targetDir, { recursive: true });

		const uploaded: string[] = [];
		const results: {
			email: string;
			filepath: string;
			columnIndexes: ColumnIndexes;
			originalRows: number;
			jsonRows: number;
			matchedRows: number;
			chatgptPrompt?: string | null;
		}[] = [];

		// Новый формат: watcher уже пишет финальные файлы в email_attachments (без incoming), работаем напрямую по пути
		if (Array.isArray(data.attachmentPaths) && data.attachmentPaths.length > 0) {
			for (const p of data.attachmentPaths) {
				try {
					const absPath = pathJoin(baseDir, p.relativePath);
					const finalName = pathBasename(absPath);

					// Если это zip — извлечём все поддерживаемые файлы и удалим архив; далее обрабатываем каждый
					if (finalName.toLowerCase().endsWith('.zip')) {
						try {
							const extractedPaths =
								await this.nasFilePreviewService.extractZipAllSupported(absPath);
							for (const extracted of extractedPaths) {
								const innerBase = pathBasename(extracted);
								const safeName = innerBase.replace(/[^\p{L}\p{N} ._-]/gu, '_');
								const timestamp = Date.now();
								const uidPart = data.uid ? `${data.uid}_` : '';
								const newFileName = `${uidPart}${timestamp}_${randomUUID()}_${safeName}`;
								const newPath = pathJoin(targetDir, newFileName);
								try {
									await fs.rename(extracted, newPath);
								} catch {
									const buf = await fs.readFile(extracted);
									await fs.writeFile(newPath, buf);
									await fs.unlink(extracted);
								}
								await this.processOneFile(
									newPath,
									baseFolder,
									relDir,
									baseDir,
									data.uid,
									data.from,
									jobId,
									uploaded,
									results,
								);
							}
							continue;
						} catch (e) {
							this.logger.warn(
								`Zip extract failed for ${finalName}: ${(e as Error).message}`,
							);
						}
					}

					await this.processOneFile(
						absPath,
						baseFolder,
						relDir,
						baseDir,
						data.uid,
						data.from,
						jobId,
						uploaded,
						results,
					);
				} catch (e) {
					this.logger.error(
						`Process failed for ${p.relativePath}: ${(e as Error).message}`,
						(e as Error).stack,
					);
				}
			}
		}

		const totalMatched = results.reduce((acc, r) => acc + (r.matchedRows ?? 0), 0);
		this.logger.log(
			`Saved ${uploaded.length} files from ${data.from}; matched products: ${totalMatched}`,
		);
		return { uploaded, from: data.from, results };
	}

	// Remove noisy worker lifecycle logs; keep only failure logs
	@OnWorkerEvent('failed')
	onFailed(job: Job | undefined, err: Error): void {
		this.logger.error(
			`Worker failed job id=${job?.id} name=${job?.name}: ${err.message}`,
			err.stack,
		);
	}
}
