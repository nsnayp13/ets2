import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES, CoreConfig } from '@ets/config';
import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { promises as fs } from 'node:fs';
import {
	basename as pathBasename,
	extname as pathExtname,
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
} from 'path';
import { randomUUID } from 'crypto';
import {
	EMAIL_TOP_LEVEL_PRICE_ATTACHMENT_EXTENSIONS,
	NasFilePreviewService,
} from './nas-file-preview.service';

const ALLOWED_EMAIL_TOP_LEVEL_EXT = new Set<string>([
	...EMAIL_TOP_LEVEL_PRICE_ATTACHMENT_EXTENSIONS,
]);
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	AutoLoadEmailMatchType,
	AutoLoadEmailRule,
	AutoLoadEmailSettings,
	EmailWatcherStateEntity,
	PriceListEntity,
} from '@ets/service';

const AUTO_LOAD_EMAIL_MATCH_TYPES: AutoLoadEmailMatchType[] = [
	'contains',
	'startsWith',
	'endsWith',
	'regex',
];

type ArchivePreproc = {
	kind: 'archive';
	attIndex: number;
	outerOriginalName: string;
	tmpRoot: string;
	inners: { absPath: string; originalFilename: string }[];
};

type FilePreproc = {
	kind: 'file';
	attIndex: number;
	outerOriginalName: string;
	buffer: Buffer;
};

type AttachmentPreproc = ArchivePreproc | FilePreproc;

/** План вложений до promote на NAS (одна логика с постановкой в очередь). */
type PlannedAutoloadAttachment =
	| {
			kind: 'file';
			priceList: PriceListEntity;
			attIndex: number;
			outerOriginalName: string;
			buffer: Buffer;
	  }
	| {
			kind: 'archive_inner';
			priceList: PriceListEntity;
			attIndex: number;
			outerOriginalName: string;
			inner: { absPath: string; originalFilename: string };
	  };

type ReadyAutoloadQueueItem = {
	priceList: PriceListEntity;
	filePath: string;
	dbFilePath: string;
	originalFilename: string;
	jobSuffix: string;
};

@Injectable()
export class EmailWatcherService implements OnModuleInit, OnModuleDestroy {
	private readonly logger = new Logger(EmailWatcherService.name);
	private imap: Imap | null = null;
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	private reconnectAttempts = 0;
	private isShuttingDown = false;
	private keepaliveTimer: ReturnType<typeof setInterval> | null = null;
	private isFetching = false;
	private lastProcessedUid = 0;
	private readonly LAST_PROCESSED_UID_KEY = 'last-processed-uid';
	private consecutiveOversizedErrors = 0;

	// Ограничения для предотвращения переполнения памяти
	private readonly MAX_MESSAGE_SIZE = 333 * 1024 * 1024; // n * 1024 * 1024 = n MB
	private readonly MAX_ATTACHMENT_SIZE = 80 * 1024 * 1024; // n * 1024 * 1024 = n MB
	private readonly MAX_ATTACHMENTS_PER_MESSAGE = 50;
	private static readonly MAX_INNER_FILES_PER_ARCHIVE = 50;

	constructor(
		private readonly coreConfig: CoreConfig,
		@InjectQueue(BULL_QUEUES.PRICELIST_UPLOADS) private readonly eventsQueue: Queue,
		private readonly em: EntityManager,
		private readonly nasFilePreviewService: NasFilePreviewService,
	) {}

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

	private normalizeAutoLoadEmailRule(rule: unknown): AutoLoadEmailRule | null {
		if (!rule || typeof rule !== 'object') return null;

		const candidate = rule as { type?: unknown; value?: unknown };
		if (
			typeof candidate.type !== 'string' ||
			!AUTO_LOAD_EMAIL_MATCH_TYPES.includes(candidate.type as AutoLoadEmailMatchType)
		) {
			return null;
		}

		const value = typeof candidate.value === 'string' ? candidate.value.trim() : '';
		if (!value) return null;

		return {
			type: candidate.type as AutoLoadEmailMatchType,
			value,
		};
	}

	private normalizeAutoLoadEmailSettings(value: unknown): AutoLoadEmailSettings | null {
		if (!value || typeof value !== 'object') return null;

		const candidate = value as {
			title?: unknown;
			fileName?: unknown;
		};

		const normalized: AutoLoadEmailSettings = {
			title: this.normalizeAutoLoadEmailRule(candidate.title),
			fileName: this.normalizeAutoLoadEmailRule(candidate.fileName),
		};

		return normalized.title || normalized.fileName ? normalized : null;
	}

	private isRuleMatch(rule: AutoLoadEmailRule | null | undefined, value: string): boolean {
		if (!rule) return true;

		switch (rule.type) {
			case 'contains':
				return value.includes(rule.value);
			case 'startsWith':
				return value.startsWith(rule.value);
			case 'endsWith':
				return value.endsWith(rule.value);
			case 'regex':
				try {
					return new RegExp(rule.value).test(value);
				} catch (error) {
					this.logger.warn(
						`Invalid auto-load regex "${rule.value}": ${(error as Error).message}`,
					);
					return false;
				}
			default:
				return false;
		}
	}

	private getAutoLoadEmailSettingsSpecificity(
		settings: AutoLoadEmailSettings | null | undefined,
	): number {
		if (!settings) return 0;
		return Number(Boolean(settings.title)) + Number(Boolean(settings.fileName));
	}

	private matchesAutoLoadEmailSettings(
		settings: AutoLoadEmailSettings | null | undefined,
		subject: string,
		attachmentFileNames: string[],
	): boolean {
		if (!settings) return true;

		const isTitleMatch = this.isRuleMatch(settings.title, subject);
		const isFileNameMatch =
			!settings.fileName ||
			attachmentFileNames.some(fileName => this.isRuleMatch(settings.fileName, fileName));

		return isTitleMatch && isFileNameMatch;
	}

	/**
	 * Архив для распаковки прайсов — только по **расширению в имени файла** (.zip / .rar).
	 * Без расширения вложение целиком не обрабатывается (см. preprocess).
	 */
	private resolvePriceArchiveExtractModeFromFilename(extLower: string): 'zip' | 'rar' | null {
		if (extLower === '.zip') {
			return 'zip';
		}
		if (extLower === '.rar') {
			return 'rar';
		}
		return null;
	}

	/** Запись во временный каталог под email-предобработку (распаковка архивов до отбора прайсов). */
	private async writeEmailPreprocessTempFile(params: {
		tmpRoot: string;
		attIndex: number;
		originalFilename: string;
		buffer: Buffer;
	}): Promise<string> {
		const safeName = (params.originalFilename || 'file').replace(/[^\p{L}\p{N} ._-]/gu, '_');
		const tmpName = `att${params.attIndex}_${randomUUID()}_${safeName}`;
		const tmpPath = pathJoin(params.tmpRoot, tmpName);
		await fs.writeFile(tmpPath, params.buffer);
		return tmpPath;
	}

	private async promoteToEmailAttachmentDir(params: {
		baseDir: string;
		targetDir: string;
		emailRelDir: string;
		messageUid: number | undefined;
		originalFilename: string;
		sourceAbsolutePath?: string;
		buffer?: Buffer;
	}): Promise<{ filePath: string; dbFilePath: string }> {
		if (!params.buffer && !params.sourceAbsolutePath) {
			throw new Error('promoteToEmailAttachmentDir: задайте buffer или sourceAbsolutePath');
		}
		const safeName = (params.originalFilename || 'file').replace(/[^\p{L}\p{N} ._-]/gu, '_');
		const uidPart = params.messageUid ? `${params.messageUid}_` : '';
		const fileName = `${uidPart}${Date.now()}_${randomUUID()}_${safeName}`;
		const tempPath = pathJoin(params.targetDir, `${fileName}.part`);
		const finalPath = pathJoin(params.targetDir, fileName);
		if (params.buffer) {
			await fs.writeFile(tempPath, params.buffer);
		} else {
			await fs.copyFile(params.sourceAbsolutePath!, tempPath);
		}
		await fs.rename(tempPath, finalPath);
		const relativePath = pathJoin(params.emailRelDir, fileName).replace(/\\/g, '/');
		const filePath = pathJoin(params.baseDir, params.emailRelDir, fileName);
		const dbFilePath = `/${relativePath}`;
		return { filePath, dbFilePath };
	}

	/**
	 * Готовит вложения: в имени файла только .zip, .rar, .csv, .xlsx, .xls, .txt.
	 * Внутри архивов — только .csv, .xlsx, .xls, .txt (как в NasFilePreviewService).
	 */
	private async preprocessPriceEmailAttachments(
		rawAttachments: ReadonlyArray<{
			filename?: string;
			contentType?: string;
			content?: Buffer | unknown;
		}>,
		targetDir: string,
	): Promise<{
		orderedEntries: AttachmentPreproc[];
		namesForMatching: string[];
		tmpRoots: Set<string>;
	}> {
		const entries: AttachmentPreproc[] = [];
		const namesForMatching: string[] = [];
		const tmpRoots = new Set<string>();
		let sharedTmpRoot: string | null = null;

		const ensureTmpRoot = async (): Promise<string> => {
			if (!sharedTmpRoot) {
				await fs.mkdir(targetDir, { recursive: true });
				sharedTmpRoot = await fs.mkdtemp(pathJoin(targetDir, 'email-pre-'));
				tmpRoots.add(sharedTmpRoot);
			}
			return sharedTmpRoot;
		};

		try {
		for (let attIndex = 0; attIndex < rawAttachments.length; attIndex++) {
			const a = rawAttachments[attIndex] as {
				filename?: string;
				contentType?: string;
				content: Buffer | NonNullable<unknown>;
			};
			const rawName = (a.filename ?? '').trim();
			const extLower = pathExtname(rawName).toLowerCase();
			if (!extLower) {
				this.logger.debug(
					`[EMAIL WATCHER] Пропуск вложения без расширения в имени файла: att=${attIndex} name=${JSON.stringify(rawName)}`,
				);
				continue;
			}
			if (!ALLOWED_EMAIL_TOP_LEVEL_EXT.has(extLower)) {
				this.logger.debug(
					`[EMAIL WATCHER] Пропуск: не прайс-вложение (допустимы ${[...EMAIL_TOP_LEVEL_PRICE_ATTACHMENT_EXTENSIONS].join(', ')}): ${rawName}`,
				);
				continue;
			}
			const nameLower = rawName.toLowerCase();
			const buf = Buffer.isBuffer(a.content) ? a.content : Buffer.from(a.content as any);
			if (buf.length > this.MAX_ATTACHMENT_SIZE) {
				this.logger.warn(
					`[EMAIL WATCHER] Пропуск слишком большого вложения при разборе: ${nameLower} (${buf.length})`,
				);
				continue;
			}

			const archiveMode = this.resolvePriceArchiveExtractModeFromFilename(extLower);
			if (archiveMode) {
				try {
					const root = await ensureTmpRoot();
					const tmpArchivePath = await this.writeEmailPreprocessTempFile({
						tmpRoot: root,
						attIndex,
						originalFilename: a.filename || `archive.${archiveMode}`,
						buffer: buf,
					});
					const extractDir = pathJoin(root, `ex_${attIndex}_${randomUUID()}`);
					const maxInner = EmailWatcherService.MAX_INNER_FILES_PER_ARCHIVE;
					const extracted =
						archiveMode === 'zip'
							? await this.nasFilePreviewService.extractSupportedFilesFromZipToDirectory(
									tmpArchivePath,
									extractDir,
									{ maxFiles: maxInner },
								)
							: await this.nasFilePreviewService.extractSupportedFilesFromRarToDirectory(
									tmpArchivePath,
									extractDir,
									{ maxFiles: maxInner },
								);
					if (extracted.length === 0) {
						this.logger.warn(
							`[EMAIL WATCHER] После распаковки (${archiveMode}) нет .csv/.xlsx/.xls/.txt: ${a.filename ?? attIndex} ct=${a.contentType ?? 'n/a'}`,
						);
						continue;
					}
					const inners = extracted.map(absPath => ({
						absPath,
						originalFilename: pathBasename(absPath),
					}));
					namesForMatching.push(...inners.map(i => i.originalFilename));
					entries.push({
						kind: 'archive',
						attIndex,
						outerOriginalName: a.filename || 'file',
						tmpRoot: root,
						inners,
					});
				} catch (e) {
					this.logger.error(
						`[EMAIL WATCHER] Ошибка распаковки вложения ${a.filename ?? attIndex}: ${(e as Error).message}`,
						(e as Error).stack,
					);
				}
			} else {
				entries.push({
					kind: 'file',
					attIndex,
					outerOriginalName: a.filename || 'file',
					buffer: buf,
				});
				namesForMatching.push(a.filename || '');
			}
		}

		entries.sort((x, y) => x.attIndex - y.attIndex);
		return { orderedEntries: entries, namesForMatching, tmpRoots };
		} catch (err) {
			for (const root of tmpRoots) {
				await fs.rm(root, { recursive: true, force: true }).catch(() => undefined);
			}
			throw err;
		}
	}

	/** Парсинг, preprocess вложений, каталоги NAS — общий вход для force и вотчера. */
	private async prepareMailAutoloadWorkContext(mailBuffer: Buffer): Promise<{
		emailAddress: string;
		subject: string;
		orderedEntries: AttachmentPreproc[];
		namesForMatching: string[];
		baseDir: string;
		targetDir: string;
		/** Сколько временных корней (распаковка архивов и т.п.) снимет disposeTmpRoots. */
		tmpPreprocDirsCount: number;
		disposeTmpRoots: () => Promise<void>;
	}> {
		const parsed = await simpleParser(mailBuffer);
		const from = parsed.from?.text ?? '';
		const emailAddress = this.extractEmailAddress(from);
		const subject = parsed.subject?.trim() ?? '';
		const rawAttachments = parsed.attachments || [];
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);
		const relDir = pathJoin(this.coreConfig.emailAttachmentsDir);
		const targetDir = pathJoin(baseDir, relDir);
		await fs.mkdir(targetDir, { recursive: true });
		const { orderedEntries, namesForMatching, tmpRoots } =
			await this.preprocessPriceEmailAttachments(rawAttachments, targetDir);
		const disposeTmpRoots = async () => {
			for (const root of tmpRoots) {
				await fs.rm(root, { recursive: true, force: true }).catch(() => undefined);
			}
		};
		return {
			emailAddress,
			subject,
			orderedEntries,
			namesForMatching,
			baseDir,
			targetDir,
			tmpPreprocDirsCount: tmpRoots.size,
			disposeTmpRoots,
		};
	}

	/**
	 * Человекочитаемое дерево вложений после preprocess (как для вотчера: файл или архив → извлечённые имена).
	 */
	private describePreprocessedAttachmentsForLog(entries: AttachmentPreproc[]): string[] {
		const lines: string[] = [];
		for (const ent of entries) {
			if (ent.kind === 'file') {
				lines.push(`вложение: ${ent.outerOriginalName}`);
			} else {
				const innerNames = ent.inners.map(i => i.originalFilename).join('; ');
				lines.push(`архив: ${ent.outerOriginalName} → внутри: ${innerNames}`);
			}
		}
		return lines;
	}

	/**
	 * Какие вложения пойдут в очередь (без записи на NAS / Bull).
	 * Должно совпадать с бывшим телом enqueueAutoloadJobsFromPreprocessedAttachments до promote.
	 */
	private async planAutoloadAttachmentsForPriceLists(
		orderedEntries: AttachmentPreproc[],
		priceLists: PriceListEntity[],
	): Promise<PlannedAutoloadAttachment[]> {
		const planned: PlannedAutoloadAttachment[] = [];
		for (const priceList of priceLists) {
			const autoLoadEmailSettings = this.normalizeAutoLoadEmailSettings(
				priceList.autoLoadEmailSettings,
			);
			const fileNameRule = autoLoadEmailSettings?.fileName ?? null;
			let countForPl = 0;

			attachLoop: for (const entry of orderedEntries) {
				if (entry.kind === 'file') {
					if (fileNameRule && !this.isRuleMatch(fileNameRule, entry.outerOriginalName)) {
						continue;
					}
					if (countForPl >= this.MAX_ATTACHMENTS_PER_MESSAGE) {
						this.logger.warn(
							`Too many attachments for priceList ${priceList.id} (count ${countForPl} >= ${this.MAX_ATTACHMENTS_PER_MESSAGE})`,
						);
						break attachLoop;
					}
					countForPl++;
					planned.push({
						kind: 'file',
						priceList,
						attIndex: entry.attIndex,
						outerOriginalName: entry.outerOriginalName,
						buffer: entry.buffer,
					});
				} else {
					for (const inner of entry.inners) {
						if (fileNameRule && !this.isRuleMatch(fileNameRule, inner.originalFilename)) {
							continue;
						}
						let innerSize: number;
						try {
							const st = await fs.stat(inner.absPath);
							innerSize = st.size;
						} catch {
							continue;
						}
						if (innerSize > this.MAX_ATTACHMENT_SIZE) {
							this.logger.warn(
								`[EMAIL WATCHER] Пропуск внутреннего файла (слишком большой): ${inner.originalFilename}`,
							);
							continue;
						}
						if (countForPl >= this.MAX_ATTACHMENTS_PER_MESSAGE) {
							this.logger.warn(
								`Too many attachments for priceList ${priceList.id} (count ${countForPl} >= ${this.MAX_ATTACHMENTS_PER_MESSAGE})`,
							);
							break attachLoop;
						}
						countForPl++;
						planned.push({
							kind: 'archive_inner',
							priceList,
							attIndex: entry.attIndex,
							outerOriginalName: entry.outerOriginalName,
							inner: {
								absPath: inner.absPath,
								originalFilename: inner.originalFilename,
							},
						});
					}
				}
			}
		}
		return planned;
	}

	private async materializePlannedAutoloadAttachmentsToReadyQueue(params: {
		planned: PlannedAutoloadAttachment[];
		baseDir: string;
		targetDir: string;
		imapUid?: number;
	}): Promise<ReadyAutoloadQueueItem[]> {
		const emailRelDir = this.coreConfig.emailAttachmentsDir;
		const ready: ReadyAutoloadQueueItem[] = [];
		for (const p of params.planned) {
			if (p.kind === 'file') {
				const saved = await this.promoteToEmailAttachmentDir({
					baseDir: params.baseDir,
					targetDir: params.targetDir,
					emailRelDir,
					messageUid: params.imapUid,
					originalFilename: p.outerOriginalName,
					buffer: p.buffer,
				});
				ready.push({
					priceList: p.priceList,
					...saved,
					originalFilename: p.outerOriginalName,
					jobSuffix: `f${p.attIndex}-${randomUUID().slice(0, 12)}`,
				});
			} else {
				const saved = await this.promoteToEmailAttachmentDir({
					baseDir: params.baseDir,
					targetDir: params.targetDir,
					emailRelDir,
					messageUid: params.imapUid,
					originalFilename: p.inner.originalFilename,
					sourceAbsolutePath: p.inner.absPath,
				});
				ready.push({
					priceList: p.priceList,
					...saved,
					originalFilename: p.inner.originalFilename,
					jobSuffix: `a${p.attIndex}-${randomUUID().slice(0, 12)}`,
				});
			}
		}
		return ready;
	}

	private async addBullJobsForReadyAutoloadQueue(
		queueItems: ReadyAutoloadQueueItem[],
		params: {
			emailAddress: string;
			jobIdNamespace: 'watcher' | 'force';
			imapUid?: number;
			forceFocusPriceListId?: number;
		},
	): Promise<number> {
		if (queueItems.length === 0) {
			return 0;
		}
		const uidPart =
			params.jobIdNamespace === 'force' &&
			params.forceFocusPriceListId != null &&
			params.imapUid != null
				? `f${params.forceFocusPriceListId}-${params.imapUid}`
				: params.imapUid != null
					? String(params.imapUid)
					: 'nouid';
		const idPrefix = params.jobIdNamespace === 'force' ? 'email-save-force' : 'email-save';

		let queued = 0;
		try {
			this.logger.log(
				`[EMAIL AUTOLOAD] Очередь save jobs: ${queueItems.length} (${params.jobIdNamespace}) uidPart=${uidPart}`,
			);
			for (const item of queueItems) {
				const job = await this.eventsQueue.add(
					BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE,
					{
						filePath: item.filePath,
						dbFilePath: item.dbFilePath,
						priceListId: item.priceList.id,
						originalFilename: item.originalFilename,
						fromAddress: params.emailAddress,
					},
					{
						jobId: `${idPrefix}-${uidPart}-${item.priceList.id}-${item.jobSuffix}`,
					},
				);
				queued += 1;
				this.logger.log(
					`[EMAIL AUTOLOAD] Queued EMAIL_ATTACHMENT_SAVE ${job.id} pricelist=${item.priceList.id} file=${item.originalFilename}`,
				);
			}
		} catch (e) {
			this.logger.error(`Queue add failed: ${(e as Error).message}`, (e as Error).stack);
		}
		return queued;
	}

	private async enqueueAutoloadJobsFromPreprocessedAttachments(params: {
		orderedEntries: AttachmentPreproc[];
		priceLists: PriceListEntity[];
		baseDir: string;
		targetDir: string;
		imapUid?: number;
		emailAddress: string;
		jobIdNamespace: 'watcher' | 'force';
		forceFocusPriceListId?: number;
		/** Уже посчитанный план — без второго прохода той же логики. */
		planned?: PlannedAutoloadAttachment[];
	}): Promise<number> {
		const planned =
			params.planned ??
			(await this.planAutoloadAttachmentsForPriceLists(
				params.orderedEntries,
				params.priceLists,
			));
		if (planned.length === 0) {
			return 0;
		}
		const ready = await this.materializePlannedAutoloadAttachmentsToReadyQueue({
			planned,
			baseDir: params.baseDir,
			targetDir: params.targetDir,
			imapUid: params.imapUid,
		});
		return this.addBullJobsForReadyAutoloadQueue(ready, {
			emailAddress: params.emailAddress,
			jobIdNamespace: params.jobIdNamespace,
			imapUid: params.imapUid,
			forceFocusPriceListId: params.forceFocusPriceListId,
		});
	}

	/**
	 * Те же этапы, что и `processMailBufferForForcePriceList`, но без promote/Bull — для перебора кандидатов в IMAP-скане.
	 */
	@CreateRequestContext()
	async mailBufferPassesForcePriceListAutoload(
		mailBuffer: Buffer,
		priceListId: number,
	): Promise<
		| {
				ok: true;
				tmpPreprocDirsRemoved: number;
				/** Как в `findPriceListsForAutoLoading`: имена для правил темы/файла. */
				namesForMatching: string[];
				attachmentTreeLines: string[];
				plannedAttachmentCount: number;
		  }
		| {
				ok: false;
				code: 'no_pricelist_match' | 'no_planned_attachments';
				tmpPreprocDirsRemoved: number;
				/** Для логов force: то же, что после preprocess (даже если письмо не прошло отбор). */
				namesForMatching: string[];
				attachmentTreeLines: string[];
		  }
	> {
		const ctx = await this.prepareMailAutoloadWorkContext(mailBuffer);
		const tmpPreprocDirsRemoved = ctx.tmpPreprocDirsCount;
		try {
			const priceListsAll = await this.findPriceListsForAutoLoading(
				ctx.emailAddress,
				ctx.subject,
				ctx.namesForMatching,
			);
			const priceLists = priceListsAll.filter(p => p.id === priceListId);
			const treeLines = this.describePreprocessedAttachmentsForLog(ctx.orderedEntries);
			const namesSnap = [...ctx.namesForMatching];
			if (priceLists.length === 0) {
				return {
					ok: false as const,
					code: 'no_pricelist_match' as const,
					tmpPreprocDirsRemoved,
					namesForMatching: namesSnap,
					attachmentTreeLines: treeLines,
				};
			}
			const planned = await this.planAutoloadAttachmentsForPriceLists(
				ctx.orderedEntries,
				priceLists,
			);
			if (planned.length === 0) {
				return {
					ok: false as const,
					code: 'no_planned_attachments' as const,
					tmpPreprocDirsRemoved,
					namesForMatching: namesSnap,
					attachmentTreeLines: treeLines,
				};
			}
			return {
				ok: true as const,
				tmpPreprocDirsRemoved,
				namesForMatching: namesSnap,
				attachmentTreeLines: treeLines,
				plannedAttachmentCount: planned.length,
			};
		} finally {
			await ctx.disposeTmpRoots();
		}
	}

	/**
	 * Распарсенное письмо из принудительного fetch: те же правила, один прайс, без изменения lastProcessedUid.
	 */
	@CreateRequestContext()
	async processMailBufferForForcePriceList(
		mailBuffer: Buffer,
		priceListId: number,
		imapUid: number,
	): Promise<number> {
		const ctx = await this.prepareMailAutoloadWorkContext(mailBuffer);
		try {
			this.logger.log(
				`[FORCE EMAIL] From="${ctx.emailAddress}" subject="${ctx.subject}" imapUid=${imapUid} priceListId=${priceListId}`,
			);
			const priceListsAll = await this.findPriceListsForAutoLoading(
				ctx.emailAddress,
				ctx.subject,
				ctx.namesForMatching,
			);
			const priceLists = priceListsAll.filter(p => p.id === priceListId);
			if (priceLists.length === 0) {
				throw new Error(
					'Письмо не соответствует настройкам автозагрузки для этого прайса (отправитель, тема или имена файлов).',
				);
			}
			const planned = await this.planAutoloadAttachmentsForPriceLists(
				ctx.orderedEntries,
				priceLists,
			);
			if (planned.length === 0) {
				throw new Error(
					'Нет вложений для загрузки после фильтрации правилами имени файла для этого прайса.',
				);
			}
			const n = await this.enqueueAutoloadJobsFromPreprocessedAttachments({
				orderedEntries: ctx.orderedEntries,
				priceLists,
				baseDir: ctx.baseDir,
				targetDir: ctx.targetDir,
				imapUid,
				emailAddress: ctx.emailAddress,
				jobIdNamespace: 'force',
				forceFocusPriceListId: priceListId,
				planned,
			});
			if (n === 0) {
				throw new Error(
					'Нет вложений для загрузки после фильтрации правилами имени файла для этого прайса.',
				);
			}
			return n;
		} finally {
			await ctx.disposeTmpRoots();
		}
	}

	/**
	 * Ищет все подходящие прайс-листы с autoLoadingEnabled=true для указанного email,
	 * темы письма и имён «логических» файлов: для не-архивов — имя вложения; для .zip/.rar —
	 * basenames файлов внутри архива после распаковки (временная папка).
	 * Порядок: выше специфичность правил, затем меньший id.
	 */
	@CreateRequestContext()
	private async findPriceListsForAutoLoading(
		email: string,
		subject: string,
		attachmentFileNames: string[],
	): Promise<PriceListEntity[]> {
		try {
			this.logger.debug(
				`[FIND_PRICELIST] Looking for email="${email}", subject="${subject}", attachments=${attachmentFileNames.join(', ')}`,
			);

			const priceLists = await this.em.find(PriceListEntity, {
				autoLoadingEnabled: true,
				autoLoadingEmail: email,
			});

			const matching = priceLists
				.filter(priceList => {
					const settings = this.normalizeAutoLoadEmailSettings(
						priceList.autoLoadEmailSettings,
					);
					return this.matchesAutoLoadEmailSettings(
						settings,
						subject,
						attachmentFileNames,
					);
				})
				.sort((left, right) => {
					const specificityDiff =
						this.getAutoLoadEmailSettingsSpecificity(
							this.normalizeAutoLoadEmailSettings(right.autoLoadEmailSettings),
						) -
						this.getAutoLoadEmailSettingsSpecificity(
							this.normalizeAutoLoadEmailSettings(left.autoLoadEmailSettings),
						);

					return specificityDiff !== 0 ? specificityDiff : left.id - right.id;
				});

			if (matching.length > 1) {
				this.logger.log(
					`[FIND_PRICELIST] Multiple matching price lists for email "${email}": ${matching.map(item => item.id).join(', ')} — обработка для каждого`,
				);
			}

			if (matching.length > 0) {
				this.logger.debug(
					`[FIND_PRICELIST] Found: ${matching.map(pl => `id=${pl.id} (${pl.name})`).join('; ')}`,
				);
			} else {
				this.logger.debug(`[FIND_PRICELIST] Not found for email: "${email}"`);
			}

			return matching;
		} catch (error) {
			this.logger.error(`Error finding price list for auto loading: ${error}`);
			return [];
		}
	}

	async onModuleInit(): Promise<void> {
		try {
			await (this.eventsQueue as any).waitUntilReady?.();
		} catch (e) {
			this.logger.warn(`Events queue not ready yet: ${(e as Error).message}`);
		}
		this.start();
	}

	async onModuleDestroy(): Promise<void> {
		this.isShuttingDown = true;
		await this.stop();
	}

	private start() {
		// Останавливаем keepalive перед reconnect
		this.stopKeepalive();

		// Закрыть ранее открытое соединение
		if (this.imap && this.imap.state !== 'disconnected') {
			this.imap.end();
		}

		const { emailFilesAddress, emailFilesPassword } = this.coreConfig;
		this.imap = new Imap({
			user: emailFilesAddress,
			password: emailFilesPassword,
			host: 'imap.yandex.ru',
			port: 993,
			tls: true,
		});

		this.imap.on('ready', () => {
			this.logger.log('IMAP connection ready');
			this.reconnectAttempts = 0;
			this.openInbox();
		});
		this.imap.on('error', err => {
			this.logger.error(`IMAP error: ${err.message}`);
			this.stopKeepalive();
			this.scheduleReconnect();
		});
		this.imap.on('end', () => {
			this.logger.warn('IMAP connection ended');
			this.stopKeepalive();
			this.scheduleReconnect();
		});
		this.imap.connect();
	}

	private startKeepalive() {
		this.stopKeepalive();
		this.keepaliveTimer = setInterval(() => {
			if (!this.imap) return;
			try {
				const imapWithNoop = this.imap as Imap & {
					noop?: (cb?: (err?: Error) => void) => void;
				};
				imapWithNoop.noop?.((err?: Error) => {
					if (err) this.logger.warn(`IMAP NOOP error: ${err.message}`);
				});
				// В качестве резервного пинга инициируем fetchNew, чтобы было движение
				this.fetchNew();
			} catch (e) {
				this.logger.warn(`Keepalive ping failed: ${(e as Error).message}`);
			}
		}, 60_000);
	}

	private stopKeepalive() {
		if (this.keepaliveTimer) {
			clearInterval(this.keepaliveTimer);
			this.keepaliveTimer = null;
		}
	}

	private scheduleReconnect() {
		if (this.isShuttingDown) return;
		if (this.reconnectTimer) return;
		this.reconnectAttempts += 1;
		const delay = Math.min(30_000, 1_000 * 2 ** (this.reconnectAttempts - 1));
		this.logger.warn(`Reconnecting to IMAP in ${delay}ms (attempt #${this.reconnectAttempts})`);
		this.reconnectTimer = setTimeout(() => {
			this.reconnectTimer = null;
			this.start();
		}, delay);
	}

	private async stop() {
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
		if (this.imap && this.imap.state !== 'disconnected') {
			this.imap.end();
		}
	}

	private openInbox() {
		if (!this.imap) return;
		this.imap.openBox('INBOX', false, async (err, box) => {
			if (err) {
				this.logger.error(`openBox error: ${err.message}`);
				this.scheduleReconnect();
				return;
			}
			this.logger.log('INBOX opened');

			// Инициализация хранилища состояния lastProcessedUid
			try {
				const uidnext = (box as any)?.uidnext as number | undefined;
				await this.loadLastProcessedUid(uidnext);
			} catch (e) {
				this.logger.warn(`State init failed: ${(e as Error).message}`);
			}
			this.startKeepalive();

			// Защита от накопления слушателей при reconnect
			(this.imap as any).removeAllListeners('mail');
			this.imap.on('mail', () => this.fetchNew());

			// При старте обработаем непрочитанные
			this.fetchNew();
		});
	}

	private fetchNew() {
		if (!this.imap) return;
		// Проверка что IMAP подключен и аутентифицирован
		if (this.imap.state !== 'authenticated') {
			this.logger.debug('Skip fetchNew(): IMAP not authenticated');
			return;
		}
		if (this.isFetching) return;
		this.isFetching = true;
		const startUid = this.lastProcessedUid > 0 ? this.lastProcessedUid + 1 : 1;
		const fetchStartTime = Date.now();
		this.logger.debug(
			`Fetch by UID range via SEQ SEARCH: UID ${startUid}:* (lastProcessedUid=${this.lastProcessedUid})`,
		);
		// Важно: imap.search() в node-imap всегда шлёт UID SEARCH — у Yandex/части бэкендов это даёт
		// «UID SEARCH Backend error». Критерий UID range остаётся тем же, но команда должна быть обычный SEARCH:
		// seq.search → SEARCH UID n:* (в ответ приходят порядковые номера писем, не UID).
		// Timeout на случай зависания search
		const searchTimeout = setTimeout(() => {
			this.logger.warn(`IMAP search appears stuck after 60s, resetting isFetching flag`);
			this.isFetching = false;
		}, 60_000);

		const imapSeq = (this.imap as any).seq as {
			search: (criteria: unknown[], cb: (err: Error | null, results: number[]) => void) => void;
			fetch: (seqnos: number[], options: { bodies: string; markSeen?: boolean }) => NodeJS.EventEmitter;
		};
		imapSeq.search([['UID', `${startUid}:*`]], (err, results) => {
			clearTimeout(searchTimeout); // Очищаем timeout в любом случае

			if (err) {
				this.logger.error(`seq.search error: ${err.message}`);
				this.isFetching = false;
				return;
			}
			if (!results || results.length === 0) {
				this.logger.debug('No messages in UID range');
				this.isFetching = false;
				return;
			}

			// results — sequence numbers; порядок обработки — по возрастанию seq (≈ по возрастанию UID в ящике).
			const seqNos = [...results].sort((a, b) => a - b);

			// Адаптивно ограничиваем количество сообщений в зависимости от предыдущих ошибок
			let maxMessagesPerBatch = 100;
			if (this.consecutiveOversizedErrors > 0) {
				maxMessagesPerBatch = Math.max(
					1,
					Math.floor(100 / Math.pow(2, this.consecutiveOversizedErrors)),
				);
			}

			const messagesToProcess = seqNos.slice(0, maxMessagesPerBatch);

			if (seqNos.length > maxMessagesPerBatch) {
				this.logger.warn(
					`Too many messages in batch (${seqNos.length}), processing only first ${maxMessagesPerBatch}`,
				);
			}

			// Timeout на случай зависания fetch
			const fetchTimeout = setTimeout(() => {
				this.logger.warn(`IMAP fetch appears stuck after 90s, resetting isFetching flag`);
				this.isFetching = false;
			}, 90_000);

			const f = imapSeq.fetch(messagesToProcess, {
				bodies: '',
				markSeen: false,
			});
			f.on('message', msg => {
				let uid: number | undefined;
				msg.on('attributes', attrs => {
					// UID сообщения для явной установки флага \\Seen
					uid = (attrs as any).uid as number | undefined;

					// Проверяем, не обработано ли уже это письмо (защита от повторной обработки)
					if (uid && uid <= this.lastProcessedUid) {
						this.logger.debug(
							`Skipping already processed message UID=${uid} (lastProcessedUid=${this.lastProcessedUid})`,
						);
						// Прекращаем обработку этого сообщения
						msg.on('end', () => {
							// Ничего не делаем, просто пропускаем
						});
						return;
					}

					this.logger.debug(`Processing message UID=${uid ?? 'unknown'}`);
				});
				const buffer: Buffer[] = [];
				let bytes = 0;
				let isOversized = false;

				msg.on('body', stream => {
					stream.on('data', chunk => {
						const buf = Buffer.from(chunk);
						bytes += buf.length;

						// Проверяем, не превышен ли максимальный размер сообщения
						if (bytes > this.MAX_MESSAGE_SIZE) {
							isOversized = true;
							this.logger.warn(
								`Message UID=${uid ?? 'unknown'} exceeded max size (${bytes} > ${this.MAX_MESSAGE_SIZE}), skipping`,
							);
							return;
						}

						buffer.push(buf);
					});
				});
				msg.on('end', async () => {
					try {
						// Проверяем еще раз, не обработано ли уже это письмо (на случай если UID установился после начала обработки)
						if (uid && uid <= this.lastProcessedUid) {
							this.logger.debug(
								`Skipping already processed message UID=${uid} (lastProcessedUid=${this.lastProcessedUid})`,
							);
							return;
						}

						this.logger.debug(`Message UID=${uid ?? 'unknown'} bytes=${bytes}`);

						// Пропускаем сообщения, превышающие лимит размера
						if (isOversized || this.shouldSkipMessage(bytes, uid)) {
							if (uid) {
								await this.updateLastProcessedUid(uid);
							}
							return;
						}

						const parsed = await simpleParser(Buffer.concat(buffer));
						const from = parsed.from?.text ?? '';

						const emailAddress = this.extractEmailAddress(from);
						const subject = parsed.subject?.trim() ?? '';
						const rawAttachments = parsed.attachments || [];

						this.logger.log(
							`[EMAIL WATCHER] Extracted email: "${emailAddress}" from "${from}" for UID=${uid ?? 'unknown'}, subject="${subject}"`,
						);

						const baseFolder = this.coreConfig.folderNas;
						const baseDir = pathIsAbsolute(baseFolder)
							? baseFolder
							: pathResolve(process.cwd(), baseFolder);

						const relDir = pathJoin(this.coreConfig.emailAttachmentsDir);
						const targetDir = pathJoin(baseDir, relDir);
						await fs.mkdir(targetDir, { recursive: true });

						const { orderedEntries, namesForMatching, tmpRoots } =
							await this.preprocessPriceEmailAttachments(rawAttachments, targetDir);

						this.logger.debug(
							`[EMAIL WATCHER] UID=${uid ?? 'unknown'} логические имена для матчинга (${namesForMatching.length}): ${namesForMatching.slice(0, 30).join('; ')}${namesForMatching.length > 30 ? '…' : ''}`,
						);

						const cleanupTmpRoots = async () => {
							for (const root of tmpRoots) {
								await fs.rm(root, { recursive: true, force: true }).catch(() => undefined);
							}
						};

						try {
							const priceLists = await this.findPriceListsForAutoLoading(
								emailAddress,
								subject,
								namesForMatching,
							);

							if (uid) {
								await this.updateLastProcessedUid(uid);
							}

							if (priceLists.length === 0) {
								this.logger.debug(
									`[EMAIL WATCHER] No price list found with auto loading enabled for email: ${emailAddress}, skipping message UID=${uid ?? 'unknown'}`,
								);
								return;
							}

							this.logger.log(
								`[EMAIL WATCHER] Found ${priceLists.length} price list(s) for auto loading (${priceLists.map(pl => `${pl.id} (${pl.name})`).join(', ')}) for email: ${emailAddress}, processing attachments...`,
							);

							const queued = await this.enqueueAutoloadJobsFromPreprocessedAttachments({
								orderedEntries,
								priceLists,
								baseDir,
								targetDir,
								imapUid: uid,
								emailAddress,
								jobIdNamespace: 'watcher',
							});
							if (queued === 0) {
								this.logger.debug(
									`[EMAIL WATCHER] No valid attachments in UID=${uid ?? 'unknown'}; skipping`,
								);
							}
						} finally {
							await cleanupTmpRoots();
						}
					} catch (e) {
						const error = e as Error;
						this.logger.error(
							`Mail parse error for UID=${uid ?? 'unknown'}: ${error.message}`,
							error.stack,
						);

						// В случае ошибки парсинга все равно обновляем lastProcessedUid, чтобы не застрять на этом сообщении
						await this.safeUpdateLastProcessedUid(uid);
					}
				});
			});
			f.on('end', () => {
				clearTimeout(fetchTimeout); // Очищаем timeout при успешном завершении

				const fetchDuration = Date.now() - fetchStartTime;
				this.logger.debug(
					`Fetch cycle finished in ${fetchDuration}ms, processed ${messagesToProcess?.length || 0} messages`,
				);

				// Сбрасываем счетчик ошибок при успешном завершении
				if (this.consecutiveOversizedErrors > 0) {
					this.consecutiveOversizedErrors = 0;
					this.logger.log(
						'Reset consecutive oversized errors counter after successful fetch',
					);
				}

				this.isFetching = false;

				// Автоповтор через минуту для обработки новых писем
				setTimeout(() => {
					if (!this.isFetching) this.fetchNew();
				}, 60_000);
			});
			f.on('error', err => {
				clearTimeout(fetchTimeout); // Очищаем timeout при ошибке fetch
				const errorMessage = err.message || 'Unknown fetch error';
				this.logger.error(`fetch error: ${errorMessage}`, err.stack);

				// Если ошибка связана с размером, попробуем пропустить проблемное сообщение
				if (
					errorMessage.includes('command or literal size is too large') ||
					errorMessage.includes('size is too large')
				) {
					this.consecutiveOversizedErrors++;
					this.logger.warn(
						`Detected oversized message (error #${this.consecutiveOversizedErrors}), will skip and continue`,
					);
					// Не продвигаем lastProcessedUid по messagesToProcess: после seq.search это
					// порядковые номера (seq), а не UID — иначе состояние вочера портится.
				}

				// Сброс флага в конце обработки ошибки
				this.isFetching = false;
			});
		});
	}

	@CreateRequestContext()
	private async loadLastProcessedUid(uidNext: number | undefined) {
		try {
			const state = await this.em.findOne(EmailWatcherStateEntity, {
				key: this.LAST_PROCESSED_UID_KEY,
			});
			if (state && state.value) {
				const num = Number(state.value);
				if (!Number.isNaN(num) && num >= 0) {
					this.lastProcessedUid = num;
					this.logger.log(`Loaded lastProcessedUid=${this.lastProcessedUid} from DB`);
					return;
				}
			}

			// Если в БД нет значения, инициализируем по UIDNEXT
			if (uidNext && uidNext > 0) {
				this.lastProcessedUid = uidNext - 1;
				await this.saveLastProcessedUid();
				this.logger.log(`Initialized lastProcessedUid=${this.lastProcessedUid} by UIDNEXT`);
			}
		} catch (e) {
			this.logger.warn(`loadLastProcessedUid failed: ${(e as Error).message}`);
		}
	}

	@CreateRequestContext()
	private async saveLastProcessedUid() {
		try {
			let state = await this.em.findOne(EmailWatcherStateEntity, {
				key: this.LAST_PROCESSED_UID_KEY,
			});

			if (state) {
				state.value = String(this.lastProcessedUid);
				state.dateUpdate = new Date();
				await this.em.flush();
			} else {
				state = new EmailWatcherStateEntity();
				state.key = this.LAST_PROCESSED_UID_KEY;
				state.value = String(this.lastProcessedUid);
				state.description = 'Last processed email UID';
				state.dateCreate = new Date();
				state.dateUpdate = new Date();
				await this.em.persistAndFlush(state);
			}
		} catch (e) {
			this.logger.warn(`saveLastProcessedUid failed: ${(e as Error).message}`);
		}
	}

	private async updateLastProcessedUid(uid: number) {
		if (uid > this.lastProcessedUid) {
			this.lastProcessedUid = uid;
			await this.saveLastProcessedUid();
		}
	}

	/**
	 * Проверяет, нужно ли пропустить сообщение из-за его размера или других ограничений
	 */
	private shouldSkipMessage(bytes: number, uid: number | undefined): boolean {
		if (bytes > this.MAX_MESSAGE_SIZE) {
			this.logger.warn(
				`Skipping oversized message UID=${uid ?? 'unknown'} (${bytes} bytes > ${this.MAX_MESSAGE_SIZE})`,
			);
			return true;
		}
		return false;
	}

	/**
	 * Безопасно обновляет lastProcessedUid с обработкой ошибок
	 */
	private async safeUpdateLastProcessedUid(uid: number | undefined) {
		if (!uid) return;

		try {
			await this.updateLastProcessedUid(uid);
		} catch (error) {
			this.logger.error(
				`Failed to update lastProcessedUid for UID=${uid}: ${(error as Error).message}`,
			);
		}
	}
}
