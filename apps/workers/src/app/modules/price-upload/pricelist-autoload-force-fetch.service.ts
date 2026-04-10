import { Injectable, Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import { EventEmitter } from 'events';
import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { PriceListEntity, type AutoLoadEmailRule, type AutoLoadEmailSettings } from '@ets/service';
import { EmailWatcherService } from './email-watcher.service';

/** Контекст для логов Bull job (анализ ошибок в проде). */
export type ForceAutoloadJobLogContext = {
	bullJobId?: string | number;
	attemptsMade?: number;
	/** Строки в Bull `job.log` (UI). Не должен бросать — оборачиваем в try/catch на вызывающей стороне. */
	jobLog?: (line: string) => Promise<void>;
};

/** Краткое описание выбранного письма (для логов оператора). */
export type ForceFetchPickedLetterInfo = {
	seqno: number;
	imapUid: number;
	subject: string;
	date: string;
	fromHeader: string;
};

/**
 * Одноразовый IMAP-запрос последнего письма от отправителя прайса (без изменения lastProcessedUid вотчера).
 */
@Injectable()
export class PricelistAutoloadForceFetchService {
	private readonly logger = new Logger(PricelistAutoloadForceFetchService.name);
	private readonly MAX_FETCH_BYTES = 333 * 1024 * 1024;
	/** Сколько последних писем в INBOX сканируем без IMAP SEARCH (Yandex часто даёт SEARCH Backend error на FROM). */
	private readonly FORCE_IMAP_HEADER_SCAN_MAX = 500;
	/**
	 * Таймаут одного поштучного FETCH целого письма (как у EmailWatcher: `bodies: ''`), иначе зависание без логов.
	 */
	private readonly FORCE_SINGLE_FULL_FETCH_TIMEOUT_MS = 90_000;
	/** Каждые N шагов писать короткий [ПРОГРЕСС] в job.log. */
	private readonly FORCE_PROGRESS_LOG_EVERY = 5;

	private jobLogPrefix(ctx: ForceAutoloadJobLogContext | undefined): string {
		const id = ctx?.bullJobId ?? '—';
		const att = ctx?.attemptsMade ?? 0;
		return `[FORCE_AUTOLOAD_JOB jobId=${id} attempt=${att}]`;
	}

	private autoLoadRuleTypeRu(type: AutoLoadEmailRule['type']): string {
		switch (type) {
			case 'contains':
				return 'содержит';
			case 'startsWith':
				return 'начинается с';
			case 'endsWith':
				return 'заканчивается на';
			case 'regex':
				return 'регулярное выражение';
			default:
				return type;
		}
	}

	/** Человекочитаемо: те же поля `autoLoadEmailSettings`, что и у `EmailWatcherService`. */
	private formatAutoLoadRuleLine(kind: string, rule: AutoLoadEmailRule | null | undefined): string {
		const v = typeof rule?.value === 'string' ? rule.value.trim() : '';
		if (!rule || !v) {
			return `${kind}: не задано — как у вотчера, ограничения нет.`;
		}
		return `${kind}: ${this.autoLoadRuleTypeRu(rule.type)} ${JSON.stringify(v)}`;
	}

	private async emitForceAutoloadCriteriaAtStart(
		jobCtx: ForceAutoloadJobLogContext | undefined,
		autoLoadingEmail: string,
		settingsRaw: AutoLoadEmailSettings | null | undefined,
	): Promise<void> {
		const settings = settingsRaw ?? null;
		const fileRule = settings?.fileName ?? null;
		const fileRuleActive =
			!!fileRule && typeof fileRule.value === 'string' && fileRule.value.trim() !== '';

		await this.emitJobAndLogger(
			jobCtx,
			'[КРИТЕРИИ] Отбор как у EmailWatcher: findPriceLists + preprocess + план вложений на одних и тех же данных.',
		);
		await this.emitJobAndLogger(
			jobCtx,
			'[КРИТЕРИИ] Скан INBOX: с конца до 500 писем, первое полностью подходящее.',
		);
		await this.emitJobAndLogger(
			jobCtx,
			`[КРИТЕРИИ] Почта отправителя (БД autoLoadingEmail = extract(from.text) письма): ${JSON.stringify(autoLoadingEmail)}`,
		);
		await this.emitJobAndLogger(
			jobCtx,
			`[КРИТЕРИИ] ${this.formatAutoLoadRuleLine('Тема письма', settings?.title ?? null)}`,
		);
		await this.emitJobAndLogger(
			jobCtx,
			`[КРИТЕРИИ] ${this.formatAutoLoadRuleLine('Правило имени файла (autoLoadEmailSettings.fileName)', fileRule)}`,
		);
		await this.emitJobAndLogger(
			jobCtx,
			'[КРИТЕРИИ] Вложения в письме: только .zip, .rar, .csv, .xlsx, .xls, .txt в имени файла; без расширения — не обрабатываем. Внутри .zip/.rar — только .csv, .xlsx, .xls, .txt.',
		);
		if (fileRuleActive) {
			await this.emitJobAndLogger(
				jobCtx,
				'[КРИТЕРИИ] Если в письме архив .zip/.rar — это правило сравнивается только с именами файлов ВНУТРИ архива (после распаковки), имя самого архива не участвует. Если вложение не архив — сравнение с именем этого вложения.',
			);
		}
		await this.emitJobAndLogger(
			jobCtx,
			'[КРИТЕРИИ] [ФАЙЛЫ] с именами появится только когда From письма совпал с почтой выше: блок «Выбрано» или «Отсев» + логические имена и дерево (архив → внутри). Пока в [ПРОГРЕСС] смотрите счётчик «писем с From …».',
		);
	}

	private truncOneLine(s: string, max: number): string {
		const t = s.replace(/\s+/g, ' ').trim();
		if (!t) {
			return '—';
		}
		if (t.length <= max) {
			return t;
		}
		return `${t.slice(0, Math.max(0, max - 1))}…`;
	}

	private async emitJobAndLogger(
		ctx: ForceAutoloadJobLogContext | undefined,
		line: string,
		level: 'log' | 'warn' | 'error' = 'log',
	): Promise<void> {
		const jlog = this.jobLogPrefix(ctx);
		const full = `${jlog} ${line}`;
		if (level === 'warn') {
			this.logger.warn(full);
		} else if (level === 'error') {
			this.logger.error(full);
		} else {
			this.logger.log(full);
		}
		try {
			await ctx?.jobLog?.(line);
		} catch {
			/* bull job.log не должен ронять IMAP-пайплайн */
		}
	}

	/**
	 * Копия {@link EmailWatcherService} — тот же extract, тот же регистр (как в findPriceListsForAutoLoading).
	 */
	private extractEmailAddress(fromString: string): string {
		if (!fromString) return '';
		const trimmed = fromString.trim();
		const angleBracketMatch = trimmed.match(/<([^>]+)>/);
		if (angleBracketMatch) {
			return angleBracketMatch[1].trim();
		}
		const emailMatch = trimmed.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
		if (emailMatch) {
			return emailMatch[1].trim();
		}
		return trimmed;
	}

	/**
	 * Одно письмо за раз, как в EmailWatcher: `seq.fetch(seq, { bodies: '', markSeen: false })`, без пачки номеров.
	 */
	private fetchSingleSeqFullRfc822(imap: Imap, seqNum: number): Promise<{
		seqno: number;
		uid: number;
		buffer: Buffer;
	} | null> {
		const seq = (imap as any).seq as {
			fetch: (
				source: number | string | number[],
				options: { bodies: string; struct?: boolean; markSeen?: boolean },
			) => import('events').EventEmitter;
		};
		return new Promise((resolve, reject) => {
			let settled = false;
			let gotMessage = false;
			const t = setTimeout(() => {
				if (settled) {
					return;
				}
				settled = true;
				reject(
					new Error(
						`Таймаут ${this.FORCE_SINGLE_FULL_FETCH_TIMEOUT_MS}ms при FETCH письма seq=${seqNum} (целиком, как у вотчера)`,
					),
				);
			}, this.FORCE_SINGLE_FULL_FETCH_TIMEOUT_MS);

			const finish = (result: { seqno: number; uid: number; buffer: Buffer } | null) => {
				if (settled) {
					return;
				}
				settled = true;
				clearTimeout(t);
				resolve(result);
			};

			const f = seq.fetch(seqNum, {
				bodies: '',
				markSeen: false,
			});

			f.on('message', (msg, seqno) => {
				gotMessage = true;
				let uid = 0;
				const chunks: Buffer[] = [];
				let bytes = 0;
				let oversized = false;
				msg.once('attributes', (attrs: { uid?: number }) => {
					if (typeof attrs.uid === 'number') {
						uid = attrs.uid;
					}
				});
				msg.on('body', (stream: NodeJS.ReadableStream) => {
					stream.on('data', (chunk: Buffer) => {
						const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
						bytes += buf.length;
						if (bytes > this.MAX_FETCH_BYTES) {
							oversized = true;
							return;
						}
						chunks.push(buf);
					});
				});
				msg.once('end', () => {
					if (oversized || chunks.length === 0) {
						finish(null);
						return;
					}
					finish({ seqno, uid, buffer: Buffer.concat(chunks) });
				});
			});
			f.once('error', (e: Error) => {
				if (settled) {
					return;
				}
				settled = true;
				clearTimeout(t);
				reject(e);
			});
			f.once('end', () => {
				setImmediate(() => {
					if (!gotMessage) {
						finish(null);
					}
				});
			});
		});
	}

	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly em: EntityManager,
		private readonly emailWatcherService: EmailWatcherService,
	) {}

	@CreateRequestContext()
	async run(
		priceListId: number,
		jobCtx?: ForceAutoloadJobLogContext,
	): Promise<{ jobsQueued: number }> {
		const jlog = this.jobLogPrefix(jobCtx);
		this.logger.log(`${jlog} phase=db_validate priceListId=${priceListId}`);

		const pl = await this.em.findOne(PriceListEntity, { id: priceListId });
		if (!pl) {
			throw new Error(`Прайс-лист ${priceListId} не найден`);
		}
		if (!pl.autoLoadingEnabled) {
			throw new Error('Автозагрузка с почты для этого прайса выключена');
		}
		const sender = (pl.autoLoadingEmail || '').trim();
		if (!sender) {
			throw new Error('В настройках прайса не указан email отправителя (autoLoadingEmail)');
		}
		this.logger.log(
			`${jlog} phase=pricelist_ok priceListId=${priceListId} name=${JSON.stringify(pl.name ?? '')} autoLoadingEnabled=true autoLoadingEmail=${JSON.stringify(sender)} note="совпадение письма: extractEmailAddress(from.text) === это значение из БД, без toLowerCase (как EmailWatcher)"`,
		);

		await this.emitForceAutoloadCriteriaAtStart(jobCtx, sender, pl.autoLoadEmailSettings);

		this.logger.log(
			`${jlog} phase=imap_connect priceListId=${priceListId} host=imap.yandex.ru note="поштучно целое письмо (FETCH bodies:'') + simpleParser — как EmailWatcher, без пачки нескольких seq"`,
		);
		const { buffer, uid: imapUid, pickedSummary } = await this.fetchLatestMessageBodyByFrom(
			sender,
			priceListId,
			jobCtx,
		);
		this.logger.log(
			`${jlog} phase=imap_done priceListId=${priceListId} imapUid=${imapUid} bodyBytes=${buffer.length}`,
		);
		await this.emitJobAndLogger(
			jobCtx,
			'[ПИСЬМО] Выбрано последнее по дате в окне письмо с полным совпадением автозагрузки (отправитель + autoLoadEmailSettings + вложения), как у вотчера.',
		);
		await this.emitJobAndLogger(jobCtx, `  Тема: ${pickedSummary.subject}`);
		await this.emitJobAndLogger(jobCtx, `  Дата (заголовок): ${pickedSummary.date}`);
		await this.emitJobAndLogger(jobCtx, `  From: ${pickedSummary.fromHeader}`);
		await this.emitJobAndLogger(
			jobCtx,
			`  IMAP: UID=${pickedSummary.imapUid}, seq=${pickedSummary.seqno}; размер тела после скачивания: ${buffer.length} байт`,
		);

		this.logger.log(
			`${jlog} phase=parse_enqueue priceListId=${priceListId} → processMailBufferForForcePriceList`,
		);
		const n = await this.emailWatcherService.processMailBufferForForcePriceList(
			buffer,
			priceListId,
			imapUid,
		);
		this.logger.log(
			`${jlog} phase=done priceListId=${priceListId} jobsQueued=${n}`,
		);
		return { jobsQueued: n };
	}

	private fetchLatestMessageBodyByFrom(
		/** Как в вотчере: `PriceListEntity.autoLoadingEmail` (уже `.trim()` с вызывающей стороны). */
		autoLoadingEmailFromDb: string,
		priceListId: number,
		jobCtx?: ForceAutoloadJobLogContext,
	): Promise<{ buffer: Buffer; uid: number; pickedSummary: ForceFetchPickedLetterInfo }> {
		const { emailFilesAddress, emailFilesPassword } = this.coreConfig;
		const jlog = this.jobLogPrefix(jobCtx);
		return new Promise<{ buffer: Buffer; uid: number; pickedSummary: ForceFetchPickedLetterInfo }>(
			(resolve, reject) => {
			const imap = new Imap({
				user: emailFilesAddress,
				password: emailFilesPassword,
				host: 'imap.yandex.ru',
				port: 993,
				tls: true,
			});
			const imapEvents = imap as unknown as EventEmitter;

			const fail = (err: Error, phase: string) => {
				this.logger.error(
					`${jlog} phase=${phase} priceListId=${priceListId} IMAP_FAIL error=${err.message}`,
				);
				try {
					imap.end();
				} catch {
					/* noop */
				}
				reject(err);
			};

			this.logger.log(`${jlog} phase=imap_socket_connect priceListId=${priceListId}`);

			imapEvents.once('ready', () => {
				this.logger.log(`${jlog} phase=imap_ready priceListId=${priceListId} → openBox INBOX readOnly=true`);
				imap.openBox('INBOX', true, (err, box) => {
					if (err) {
						fail(err, 'openBox');
						return;
					}
					const inbox = box as {
						messages?: { total?: number; new?: number };
						uidnext?: number;
						uidvalidity?: number;
					};
					this.logger.log(
						`${jlog} phase=openBox_ok priceListId=${priceListId} inboxTotal=${inbox.messages?.total ?? 'n/a'} inboxNew=${inbox.messages?.new ?? 'n/a'} uidnext=${inbox.uidnext ?? 'n/a'} uidvalidity=${inbox.uidvalidity ?? 'n/a'}`,
					);
					const totalMsgs = inbox.messages?.total ?? 0;
					if (totalMsgs <= 0) {
						fail(
							new Error('INBOX пуст: нечего скачивать'),
							'inbox_empty',
						);
						return;
					}
					const maxSteps = Math.min(this.FORCE_IMAP_HEADER_SCAN_MAX, totalMsgs);
					const rangeLowSeq = Math.max(1, totalMsgs - maxSteps + 1);

					this.logger.log(
						`${jlog} phase=inbox_scan_start priceListId=${priceListId} total=${totalMsgs} mode=one_rfc822_per_seq maxSteps=${maxSteps} seqRange≈${totalMsgs}↓${rangeLowSeq} autoLoadingEmail=${JSON.stringify(autoLoadingEmailFromDb)} note="как EmailWatcher: extract(from)=autoLoadingEmail БД; на шаг FETCH bodies:'' + simpleParser"`,
					);

					void (async () => {
						try {
							type Match = { seqno: number; uid: number };
							let pickedMatch: Match | null = null;
							let pickedMeta: { subject: string; date: string; fromHeader: string } | null = null;
							let pickedBuffer: Buffer | null = null;
							/** Отправитель совпал, но тема/файлы не прошли те же проверки, что `EmailWatcherService.processMailBufferForForcePriceList`. */
							let skippedAfterAutoloadGate = 0;
							let lettersParsedOk = 0;
							/** Сколько писем с From = autoLoadingEmail уже дошли до preprocess (там появляются имена в [ФАЙЛЫ]). */
							let matchingSenderSeen = 0;

							const emitStepProgress = async (seq: number, stepIndex: number) => {
								if (this.FORCE_PROGRESS_LOG_EVERY <= 0) {
									return;
								}
								if ((stepIndex + 1) % this.FORCE_PROGRESS_LOG_EVERY !== 0) {
									return;
								}
								await this.emitJobAndLogger(
									jobCtx,
									`[ПРОГРЕСС] шаг ${stepIndex + 1}/${maxSteps} seq=${seq}; писем с From «${autoLoadingEmailFromDb}»: ${matchingSenderSeen} — при совпадении From ниже [ОТБОР] → имена и [ФАЙЛЫ]`,
								);
							};

							for (let step = 0; step < maxSteps; step++) {
								const seqNum = totalMsgs - step;

								let one: Awaited<ReturnType<PricelistAutoloadForceFetchService['fetchSingleSeqFullRfc822']>>;
								try {
									one = await this.fetchSingleSeqFullRfc822(imap, seqNum);
								} catch (e) {
									const msg = e instanceof Error ? e.message : String(e);
									this.logger.warn(
										`${jlog} phase=seq_full_fetch_warn priceListId=${priceListId} seq=${seqNum} error=${msg}`,
									);
									await this.emitJobAndLogger(
										jobCtx,
										`[ПРОГРЕСС] seq=${seqNum} пропуск после ошибки FETCH: ${msg}`,
									);
									await emitStepProgress(seqNum, step);
									continue;
								}
								if (!one) {
									this.logger.warn(
										`${jlog} phase=seq_full_fetch_skip priceListId=${priceListId} seq=${seqNum} note="нет тела / слишком большое / пустой ответ"`,
									);
									await emitStepProgress(seqNum, step);
									continue;
								}

								const { seqno, uid, buffer: rawBuf } = one;
								let parsed: Awaited<ReturnType<typeof simpleParser>>;
								try {
									parsed = await simpleParser(rawBuf);
								} catch (e) {
									const msg = e instanceof Error ? e.message : String(e);
									this.logger.warn(
										`${jlog} phase=mailparser_warn priceListId=${priceListId} seq=${seqNum} error=${msg}`,
									);
									await this.emitJobAndLogger(
										jobCtx,
										`[ПРОГРЕСС] seq=${seqNum} simpleParser ошибка, пропуск: ${msg}`,
									);
									await emitStepProgress(seqNum, step);
									continue;
								}

								lettersParsedOk += 1;
								const emailAddress = this.extractEmailAddress(parsed.from?.text ?? '');
								const subject = parsed.subject?.trim() ?? '—';
								const date =
									parsed.date instanceof Date ? parsed.date.toISOString() : '—';
								const fromHeader = this.truncOneLine(parsed.from?.text ?? '', 200);
								/** Как findPriceListsForAutoLoading: строгое равенство с полем в БД, без lowerCase. */
								const fromOk = emailAddress === autoLoadingEmailFromDb;

								if (!fromOk) {
									/** Чужой From — молча, без job-log и без non‑From сэмплов (как просили). */
									continue;
								}

								matchingSenderSeen += 1;
								await this.emitJobAndLogger(
									jobCtx,
									`[ОТБОР] seq=${seqno}: совпал отправитель «${autoLoadingEmailFromDb}» — читаю названия файлов (preprocess как у вотчера; архив → имена внутри), потом проверка темы/имён по прайсу ${priceListId}. Не ок — следующее письмо.`,
								);
								const gate = await this.emailWatcherService.mailBufferPassesForcePriceListAutoload(
									rawBuf,
									priceListId,
								);
								if (gate.ok === true) {
									await this.emitJobAndLogger(
										jobCtx,
										'[ОТБОР] Правила прайса выполнены — письмо подходит, скан останавливаем.',
									);
									const namesJoin = gate.namesForMatching.join('; ');
									const namesShown =
										gate.namesForMatching.length > 35
											? `${gate.namesForMatching.slice(0, 35).join('; ')} … (+${gate.namesForMatching.length - 35})`
											: namesJoin;
									await this.emitJobAndLogger(
										jobCtx,
										`[ФАЙЛЫ] Письмо выбрано seq=${seqno} uid=${uid} дата=${date} тема=${subject} почта=${emailAddress} размер=${rawBuf.length}b`,
									);
									await this.emitJobAndLogger(
										jobCtx,
										`[ФАЙЛЫ] Логические имена для матчинга (${gate.namesForMatching.length}) — тот же массив, что в findPriceLists (namesForMatching): ${namesShown || '—'}`,
									);
									await this.emitJobAndLogger(
										jobCtx,
										'[ФАЙЛЫ] Расшифровка: для неархивного вложения в списке — имя файла вложения; для .zip/.rar в списке только имена извлечённых прайсов (имя архива сюда не попадает). Правило «имя файла» в настройках сверяется с этими строками.',
									);
									for (const treeLine of gate.attachmentTreeLines) {
										await this.emitJobAndLogger(jobCtx, `[ФАЙЛЫ] ${treeLine}`);
									}
									await this.emitJobAndLogger(
										jobCtx,
										`[ФАЙЛЫ] План очереди (promote): ${gate.plannedAttachmentCount} поз. ` +
											`В queue попадут те же пары вложение×файл, что и у вотчера (для архива — отбор по inner, не по имени .zip/.rar). ` +
											`Tmp предобработки снято: ${gate.tmpPreprocDirsRemoved}. Далее — копии на NAS и jobs.`,
									);
									pickedMatch = { seqno, uid };
									pickedMeta = { subject, date, fromHeader };
									pickedBuffer = rawBuf;
									await emitStepProgress(seqNum, step);
									break;
								}
								skippedAfterAutoloadGate += 1;
								const names = gate.namesForMatching;
								const reason =
									gate.code === 'no_pricelist_match'
										? 'не прошло findPriceLists (тема или логические имена vs autoLoadEmailSettings)'
										: names.length === 0
											? 'прайс найден, но после preprocess нет вложений для очереди (0 логических имён — см. дерево ниже и логи [EMAIL WATCHER])'
											: 'прайс найден, но план вложений пуст (правило имени файла в UI отсекло все вложения)';
								const namesShown =
									names.length > 40
										? `${names.slice(0, 40).join('; ')} … (+${names.length - 40})`
										: names.join('; ');
								await this.emitJobAndLogger(
									jobCtx,
									`[ФАЙЛЫ] Отсев seq=${seqno} uid=${uid} дата=${date} тема=${subject} — ${reason}`,
								);
								await this.emitJobAndLogger(
									jobCtx,
									`[ФАЙЛЫ] Логические имена preprocess/findPriceLists (${names.length}): ${namesShown || '—'}`,
								);
								for (const treeLine of gate.attachmentTreeLines) {
									await this.emitJobAndLogger(jobCtx, `[ФАЙЛЫ] ${treeLine}`);
								}
								await this.emitJobAndLogger(
									jobCtx,
									'[ОТБОР] По этому письму прайс не подошёл — иду к следующему (с конца INBOX).',
								);

								await emitStepProgress(seqNum, step);
							}

							await this.emitJobAndLogger(
								jobCtx,
								`[ИТОГ СКАНА] Шагов до ${maxSteps}; разобрано писем: ${lettersParsedOk}; ` +
									`полное совпадение автозагрузки (как processMailBufferForForcePriceList): ${pickedMatch ? 'да' : 'нет'}; ` +
									`пропущено с верным отправителем, но без правил/вложений: ${skippedAfterAutoloadGate}.`,
							);

							if (!pickedMatch || !pickedBuffer) {
								const scanHint =
									lettersParsedOk < maxSteps
										? ` Успешно разобрано меньше шагов: ${lettersParsedOk}/${maxSteps} (пропуски — см. [ПРОГРЕСС]).`
										: '';
								const gateHint =
									skippedAfterAutoloadGate > 0
										? ` Было писем с нужным From, но не прошли тема/regex вложений для прайса ${priceListId}: ${skippedAfterAutoloadGate}. Проверьте autoLoadEmailSettings в UI.`
										: '';
								fail(
									new Error(
										`Среди последних ${maxSteps} писем INBOX (seq ${totalMsgs}…${rangeLowSeq}) не найдено письма с полной автозагрузкой для прайса ${priceListId} ` +
											`(отправитель «${autoLoadingEmailFromDb}» + те же правила, что у EmailWatcher). ` +
											gateHint +
											` Иначе: нет писем с этим From в окне, письмо старее окна, не INBOX. ` +
											scanHint,
									),
									'inbox_scan_no_autoload_match',
								);
								return;
							}

							const maxSeqNo = pickedMatch.seqno;
							let fetchedUid = pickedMatch.uid > 0 ? pickedMatch.uid : 0;
							this.logger.log(
								`${jlog} phase=inbox_scan_ok priceListId=${priceListId} skippedWrongAutoloadRules=${skippedAfterAutoloadGate} chosenSeq=${maxSeqNo} imapUid=${fetchedUid || 'n/a'}`,
							);
							imap.end();
							if (!fetchedUid) {
								fail(
									new Error(
										`FORCE IMAP: не удалось определить UID для seq=${maxSeqNo}, autoLoadingEmail="${autoLoadingEmailFromDb}"`,
									),
									'seq_no_uid',
								);
								return;
							}
							this.logger.log(
								`${jlog} phase=imap_message_ready priceListId=${priceListId} imapUid=${fetchedUid} assembledBytes=${pickedBuffer.length} note="тело уже скачано на шаге скана, повторного FETCH нет"`,
							);
							const sm = pickedMeta;
							resolve({
								buffer: pickedBuffer,
								uid: fetchedUid,
								pickedSummary: {
									seqno: maxSeqNo,
									imapUid: fetchedUid,
									subject: sm?.subject ?? '—',
									date: sm?.date ?? '—',
									fromHeader: sm?.fromHeader ?? '—',
								},
							});
						} catch (e) {
							fail(e instanceof Error ? e : new Error(String(e)), 'inbox_scan_sequential');
						}
					})();
				});
			});

			imapEvents.once('error', (e: Error) => fail(e, 'imap_connection'));
			imap.connect();
		});
	}
}
