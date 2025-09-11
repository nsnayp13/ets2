import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue, QueueEvents } from 'bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES, CoreConfig } from '@ets/config';
import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { promises as fs } from 'node:fs';
import { existsSync } from 'node:fs';
import { join as pathJoin, resolve as pathResolve } from 'path';

@Injectable()
export class EmailWatcherService implements OnModuleInit, OnModuleDestroy {
	private readonly logger = new Logger(EmailWatcherService.name);
	private imap: Imap | null = null;
	private eventsQueueEvents: QueueEvents | null = null;
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	private reconnectAttempts = 0;
	private isShuttingDown = false;
	private keepaliveTimer: ReturnType<typeof setInterval> | null = null;
	private isFetching = false;
	private lastProcessedUid = 0;
	private stateFilePath: string | null = null;
	private repoRootPath: string | null = null;

	constructor(
		private readonly coreConfig: CoreConfig,
		@InjectQueue(BULL_QUEUES.EMAIL_ATTACHMENTS) private readonly eventsQueue: Queue,
	) {}

	async onModuleInit(): Promise<void> {
		// Дождёмся готовности подключения к Redis для очереди событий,
		// чтобы исключить ошибки добавления задач при старте
		try {
			// bullmq Queue имеет метод waitUntilReady
			await (this.eventsQueue as any).waitUntilReady?.();
		} catch (e) {
			this.logger.warn(`Events queue not ready yet: ${(e as Error).message}`);
		}

		// В продакшене отключим шумные события очереди
		try {
			const connection = (this.eventsQueue as any).opts?.connection;
			this.eventsQueueEvents = new QueueEvents(BULL_QUEUES.EMAIL_ATTACHMENTS, { connection });
			this.eventsQueueEvents.on('failed', ({ jobId, failedReason }) =>
				this.logger.error(`QueueEvents: failed jobId=${jobId} reason=${failedReason}`),
			);
		} catch (e) {
			this.logger.warn(`QueueEvents init failed: ${(e as Error).message}`);
		}
		this.start();
	}

	async onModuleDestroy(): Promise<void> {
		this.isShuttingDown = true;
		await this.stop();
		if (this.eventsQueueEvents) {
			await this.eventsQueueEvents.close();
			this.eventsQueueEvents = null;
		}
	}

	private start() {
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
				const findRepoRoot = (startDir: string): string => {
					let current = startDir;
					for (let i = 0; i < 10; i += 1) {
						if (existsSync(pathJoin(current, 'nx.json'))) return current;
						const parent = pathResolve(current, '..');
						if (parent === current) break;
						current = parent;
					}
					return startDir;
				};
				this.repoRootPath = findRepoRoot(__dirname);
				const baseFolder = this.coreConfig.folderNas;
				const stateDir = pathJoin(this.repoRootPath, baseFolder, '.state');
				await fs.mkdir(stateDir, { recursive: true });
				this.stateFilePath = pathJoin(stateDir, 'email-watcher-last-uid.txt');
				const uidnext = (box as any)?.uidnext as number | undefined;
				await this.loadLastProcessedUid(uidnext);
			} catch (e) {
				this.logger.warn(`State init failed: ${(e as Error).message}`);
			}
			this.startKeepalive();
			this.imap.on('mail', () => this.fetchNew());
			// При старте обработаем непрочитанные
			this.fetchNew();
		});
	}

	private fetchNew() {
		if (!this.imap) return;
		if (this.isFetching) return;
		this.isFetching = true;
		const startUid = this.lastProcessedUid > 0 ? this.lastProcessedUid + 1 : 1;
		this.logger.debug(
			`Fetch by UID range: ${startUid}:* (lastProcessedUid=${this.lastProcessedUid})`,
		);
		// Получим список UID через search, затем fetch по ним
		this.imap.search([['UID', `${startUid}:*`]], (err, results) => {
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
			const f = this.imap.fetch(results, { bodies: '', markSeen: false });
			f.on('message', msg => {
				let uid: number | undefined;
				msg.on('attributes', attrs => {
					// UID сообщения для явной установки флага \\Seen
					uid = (attrs as any).uid as number | undefined;
					this.logger.debug(`Processing message UID=${uid ?? 'unknown'}`);
				});
				const buffer: Buffer[] = [];
				let bytes = 0;
				msg.on('body', stream => {
					stream.on('data', chunk => {
						const buf = Buffer.from(chunk);
						bytes += buf.length;
						buffer.push(buf);
					});
				});
				msg.on('end', async () => {
					try {
						this.logger.debug(`Message UID=${uid ?? 'unknown'} bytes=${bytes}`);
						const parsed = await simpleParser(Buffer.concat(buffer));
						const from = parsed.from?.text ?? '';
						const subject = parsed.subject ?? '';
						const attachments = (parsed.attachments || []).map(a => ({
							filename: a.filename || 'file',
							content: a.content.toString('base64'),
							contentType: a.contentType,
						}));

						this.logger.debug(
							`Parsed UID=${uid ?? 'unknown'} from="${from}" subject="${subject}" attachments=${attachments.length}`,
						);

						if (attachments.length > 0 && uid) {
							try {
								this.logger.debug(
									`Enqueue start UID=${uid} attachments=${attachments.length}`,
								);
								const job = await this.eventsQueue.add(
									BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE,
									{ from, attachments, uid },
									{
										removeOnComplete: { count: 100 },
										removeOnFail: { count: 100 },
										attempts: 5,
										backoff: { type: 'exponential', delay: 3000 },
										jobId: `email-uid-${uid}`,
									},
								);
								this.logger.debug?.(
									`Queued UID=${uid} jobId=${job.id} attachments=${attachments.length}`,
								);
								await this.updateLastProcessedUid(uid);
							} catch (e) {
								this.logger.error(
									`Queue add failed (UID=${uid ?? 'unknown'}): ${(e as Error).message}`,
									(e as Error).stack,
								);
							}
						} else {
							this.logger.debug(
								`No attachments in UID=${uid ?? 'unknown'}; skipping enqueue`,
							);
							if (uid) {
								await this.updateLastProcessedUid(uid);
							}
						}
					} catch (e) {
						this.logger.error('mail parse error', (e as Error).stack);
					}
				});
			});
			f.on('end', () => {
				this.logger.debug('Fetch cycle finished');
				this.isFetching = false;
			});
			f.on('error', err => this.logger.error(`fetch error: ${err.message}`));
		});
	}

	private async loadLastProcessedUid(uidNext: number | undefined) {
		try {
			if (!this.stateFilePath) return;
			if (existsSync(this.stateFilePath)) {
				const content = await fs.readFile(this.stateFilePath, 'utf8');
				const num = Number(content.trim());
				if (!Number.isNaN(num) && num >= 0) {
					this.lastProcessedUid = num;
					this.logger.log(`Loaded lastProcessedUid=${this.lastProcessedUid} from state`);
					return;
				}
			}
			if (uidNext && uidNext > 0) {
				this.lastProcessedUid = uidNext - 1;
				await this.saveLastProcessedUid();
				this.logger.log(`Initialized lastProcessedUid=${this.lastProcessedUid} by UIDNEXT`);
			}
		} catch (e) {
			this.logger.warn(`loadLastProcessedUid failed: ${(e as Error).message}`);
		}
	}

	private async saveLastProcessedUid() {
		try {
			if (!this.stateFilePath) return;
			await fs.writeFile(this.stateFilePath, String(this.lastProcessedUid), 'utf8');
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
}
