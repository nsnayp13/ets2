import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES, CoreConfig } from '@ets/config';
import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { promises as fs } from 'node:fs';
import { join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { randomUUID } from 'crypto';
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

	constructor(
		private readonly coreConfig: CoreConfig,
		@InjectQueue(BULL_QUEUES.PRICELIST_UPLOADS) private readonly eventsQueue: Queue,
		private readonly em: EntityManager,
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
	 * Ищет подходящий прайс-лист с autoLoadingEnabled=true для указанного email,
	 * темы письма и имени файла вложения.
	 * @param email - email адрес
	 * @param subject - тема письма
	 * @param attachmentFileNames - имена файлов вложений
	 * @returns найденный прайс-лист или null
	 */
	@CreateRequestContext()
	private async findPriceListForAutoLoading(
		email: string,
		subject: string,
		attachmentFileNames: string[],
	): Promise<PriceListEntity | null> {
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

			const priceList = matching[0] ?? null;

			if (matching.length > 1) {
				this.logger.warn(
					`[FIND_PRICELIST] Multiple matching price lists for email "${email}": ${matching.map(item => item.id).join(', ')}. Using ${matching[0].id}.`,
				);
			}

			if (priceList) {
				this.logger.debug(
					`[FIND_PRICELIST] Found: id=${priceList.id}, name=${priceList.name}`,
				);
			} else {
				this.logger.debug(`[FIND_PRICELIST] Not found for email: "${email}"`);
			}

			return priceList;
		} catch (error) {
			this.logger.error(`Error finding price list for auto loading: ${error}`);
			return null;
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
			`Fetch by UID range: ${startUid}:* (lastProcessedUid=${this.lastProcessedUid})`,
		);
		// Получим список UID через search, затем fetch по ним
		// Timeout на случай зависания search
		const searchTimeout = setTimeout(() => {
			this.logger.warn(`IMAP search appears stuck after 60s, resetting isFetching flag`);
			this.isFetching = false;
		}, 60_000);

		this.imap.search([['UID', `${startUid}:*`]], (err, results) => {
			clearTimeout(searchTimeout); // Очищаем timeout в любом случае

			if (err) {
				this.logger.error(`search error: ${err.message}`);
				this.isFetching = false;
				return;
			}
			if (!results || results.length === 0) {
				this.logger.debug('No messages in UID range');
				this.isFetching = false;
				return;
			}

			// Фильтруем уже обработанные UID (на случай если lastProcessedUid обновился между вызовами)
			const unprocessedResults = results.filter(uid => uid > this.lastProcessedUid);

			if (unprocessedResults.length === 0) {
				this.logger.debug(
					`All messages in batch already processed (lastProcessedUid=${this.lastProcessedUid}), skipping`,
				);
				this.isFetching = false;
				return;
			}

			// Адаптивно ограничиваем количество сообщений в зависимости от предыдущих ошибок
			let maxMessagesPerBatch = 100;
			if (this.consecutiveOversizedErrors > 0) {
				maxMessagesPerBatch = Math.max(
					1,
					Math.floor(100 / Math.pow(2, this.consecutiveOversizedErrors)),
				);
			}

			const messagesToProcess = unprocessedResults.slice(0, maxMessagesPerBatch);

			if (unprocessedResults.length > maxMessagesPerBatch) {
				this.logger.warn(
					`Too many messages in batch (${unprocessedResults.length}), processing only first ${maxMessagesPerBatch}`,
				);
			}

			if (results.length > unprocessedResults.length) {
				this.logger.debug(
					`Filtered out ${results.length - unprocessedResults.length} already processed messages`,
				);
			}

			// Timeout на случай зависания fetch
			const fetchTimeout = setTimeout(() => {
				this.logger.warn(`IMAP fetch appears stuck after 90s, resetting isFetching flag`);
				this.isFetching = false;
			}, 90_000);

			const f = this.imap.fetch(messagesToProcess, {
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

						// ⚠️ ИЗМЕНЕНИЕ: Сначала извлекаем email и проверяем наличие прайс-листа
						const emailAddress = this.extractEmailAddress(from);
						const subject = parsed.subject?.trim() ?? '';
						const attachmentFileNames = (parsed.attachments || []).map(
							attachment => attachment.filename || '',
						);
						this.logger.log(
							`[EMAIL WATCHER] Extracted email: "${emailAddress}" from "${from}" for UID=${uid ?? 'unknown'}, subject="${subject}"`,
						);

						// Ищем прайс-лист с autoLoadingEnabled=true для этого email
						const priceList = await this.findPriceListForAutoLoading(
							emailAddress,
							subject,
							attachmentFileNames,
						);

						// Обновляем UID сразу после проверки прайс-листа, чтобы не обрабатывать письмо повторно
						// Это важно, чтобы даже если произойдет ошибка дальше, письмо не обрабатывалось снова
						if (uid) {
							await this.updateLastProcessedUid(uid);
						}

						// Если прайс-лист не найден - пропускаем письмо
						if (!priceList) {
							this.logger.debug(
								`[EMAIL WATCHER] No price list found with auto loading enabled for email: ${emailAddress}, skipping message UID=${uid ?? 'unknown'}`,
							);
							return;
						}

						// Прайс-лист найден - продолжаем обработку
						this.logger.log(
							`[EMAIL WATCHER] Found price list for auto loading: ${priceList.id} (${priceList.name}) for email: ${emailAddress}, processing attachments...`,
						);

						const autoLoadEmailSettings = this.normalizeAutoLoadEmailSettings(
							priceList.autoLoadEmailSettings,
						);
						const fileNameRule = autoLoadEmailSettings?.fileName ?? null;

						// Теперь фильтруем вложения (только если прайс-лист найден)
						const bannedExt = [
							'.jpg',
							'.jpeg',
							'.png',
							'.gif',
							'.bmp',
							'.svg',
							'.webp',
							'.mp4',
							'.avi',
							'.mov',
							'.mkv',
							'.webm',
							'.mpeg',
							'.mpg',
							'.doc',
							'.docx',
							'.pdf',
						];
						const filtered = (parsed.attachments || []).filter(a => {
							const ct = (a.contentType || '').toLowerCase();
							if (ct.startsWith('image/') || ct.startsWith('video/')) return false;
							const name = (a.filename || '').toLowerCase();
							if (bannedExt.some(ext => name.endsWith(ext))) return false;
							if (fileNameRule && !this.isRuleMatch(fileNameRule, a.filename || '')) {
								return false;
							}

							// Проверяем размер вложения
							const size = Buffer.isBuffer(a.content) ? a.content.length : 0;
							if (size > this.MAX_ATTACHMENT_SIZE) {
								this.logger.warn(
									`Skipping oversized attachment: ${name} (${size} bytes > ${this.MAX_ATTACHMENT_SIZE})`,
								);
								return false;
							}

							return true;
						});

						// Ограничиваем количество вложений
						if (filtered.length > this.MAX_ATTACHMENTS_PER_MESSAGE) {
							this.logger.warn(
								`Too many attachments in message UID=${uid ?? 'unknown'} (${filtered.length} > ${this.MAX_ATTACHMENTS_PER_MESSAGE}), processing only first ${this.MAX_ATTACHMENTS_PER_MESSAGE}`,
							);
							filtered.splice(this.MAX_ATTACHMENTS_PER_MESSAGE);
						}

						// Если нет подходящих вложений - обновляем UID и выходим
						if (filtered.length === 0) {
							this.logger.debug(
								`[EMAIL WATCHER] No valid attachments in UID=${uid ?? 'unknown'}; skipping`,
							);
							if (uid) {
								await this.updateLastProcessedUid(uid);
							}
							return;
						}

						// Сохраняем вложения на NAS только если прайс-лист найден
						const baseFolder = this.coreConfig.folderNas;
						const baseDir = pathIsAbsolute(baseFolder)
							? baseFolder
							: pathResolve(process.cwd(), baseFolder);

						const relDir = pathJoin(this.coreConfig.emailAttachmentsDir);
						const targetDir = pathJoin(baseDir, relDir);
						await fs.mkdir(targetDir, { recursive: true });

						const attachmentPaths: {
							relativePath: string;
							originalFilename: string;
							contentType?: string;
						}[] = [];
						for (const a of filtered) {
							const safeName = (a.filename || 'file').replace(
								/[^\p{L}\p{N} ._-]/gu,
								'_',
							);
							const timestamp = Date.now();
							const uidPart = uid ? `${uid}_` : '';
							const fileName = `${uidPart}${timestamp}_${randomUUID()}_${safeName}`;
							const tempPath = pathJoin(targetDir, `${fileName}.part`);
							const finalPath = pathJoin(targetDir, fileName);
							const buf = Buffer.isBuffer(a.content)
								? a.content
								: Buffer.from(a.content as any);
							await fs.writeFile(tempPath, buf);
							await fs.rename(tempPath, finalPath);
							attachmentPaths.push({
								relativePath: pathJoin(
									this.coreConfig.emailAttachmentsDir,
									fileName,
								),
								originalFilename: a.filename || 'file',
								contentType: a.contentType,
							});
						}

						this.logger.debug(
							`Parsed UID=${uid ?? 'unknown'} from="${from}" attachmentPaths=${attachmentPaths.length}`,
						);

						// Создаем отдельную задачу EMAIL_ATTACHMENT_SAVE для каждого файла
						try {
							this.logger.log(
								`[EMAIL WATCHER] Processing UID=${uid} with ${attachmentPaths.length} attachments for priceList ${priceList.id}`,
							);

							for (const attachmentPath of attachmentPaths) {
								const filePath = pathJoin(baseDir, attachmentPath.relativePath);
								// Формируем относительный путь для БД: /uploads/pricelist_uploads/email_attachments/filename
								const dbFilePath = `/${attachmentPath.relativePath.replace(/\\/g, '/')}`;

								const job = await this.eventsQueue.add(
									BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE,
									{
										filePath,
										dbFilePath, // Относительный путь для сохранения в БД
										priceListId: priceList.id,
										originalFilename: attachmentPath.originalFilename,
										fromAddress: emailAddress,
									},
									{
										jobId: `email-save-${uid}-${attachmentPath.originalFilename}`,
									},
								);

								this.logger.log(
									`[EMAIL WATCHER] Queued EMAIL_ATTACHMENT_SAVE job: ${job.id} for file: ${attachmentPath.originalFilename}`,
								);
							}

							// UID уже обновлен выше, не обновляем повторно
						} catch (e) {
							this.logger.error(
								`Queue add failed (UID=${uid ?? 'unknown'}): ${(e as Error).message}`,
								(e as Error).stack,
							);
							// UID уже обновлен выше, не нужно обновлять повторно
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

					// Обновляем lastProcessedUid чтобы пропустить проблемное сообщение
					if (messagesToProcess && messagesToProcess.length > 0) {
						const maxUid = Math.max(...messagesToProcess);
						this.lastProcessedUid = maxUid;
						this.saveLastProcessedUid();
						this.logger.warn(`Skipped to UID ${maxUid} due to oversized message`);

						// Если у нас много ошибок подряд, увеличиваем размер пропуска
						if (this.consecutiveOversizedErrors > 3) {
							this.lastProcessedUid += this.consecutiveOversizedErrors * 10;
							this.saveLastProcessedUid();
							this.logger.warn(
								`Advanced UID to ${this.lastProcessedUid} due to ${this.consecutiveOversizedErrors} consecutive errors`,
							);
						}
					}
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
