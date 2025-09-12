import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import { promises as fs } from 'node:fs';
import {
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
	basename as pathBasename,
} from 'path';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService, ColumnIndexes } from './chatgpt-column-detector.service';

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

	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly nasFilePreviewService: NasFilePreviewService,
		private readonly chatGptColumnDetectorService: ChatGptColumnDetectorService,
	) {
		super();
	}

	async process(
		job: Job<{
			from: string;
			uid?: number;
			attachments?: AttachmentDto[];
			attachmentPaths?: AttachmentPathDto[];
		}>,
	): Promise<any> {
		this.logger.debug?.(
			`Job received id=${job.id} name=${job.name} attachments=${job.data.attachments?.length ?? 0} attachmentPaths=${job.data.attachmentPaths?.length ?? 0}`,
		);
		switch (job.name) {
			case BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE:
				return this.handleSave(job.data);
			default:
				throw new Error(`Unknown job: ${job.name}`);
		}
	}

	private async handleSave(data: {
		from: string;
		uid?: number;
		attachments?: AttachmentDto[];
		attachmentPaths?: AttachmentPathDto[];
	}) {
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
		}[] = [];

		// Новый формат: относительные пути от FOLDER_NAS
		if (Array.isArray(data.attachmentPaths) && data.attachmentPaths.length > 0) {
			for (const p of data.attachmentPaths) {
				try {
					const absSrc = pathJoin(baseDir, p.relativePath);
					const finalName = pathBasename(absSrc);
					const absDst = pathJoin(targetDir, finalName);

					// Пытаемся перенести; делаем идемпотентно на случай ретраев
					try {
						await fs.rename(absSrc, absDst);
					} catch (e) {
						// Если источника нет, но при этом файл уже на месте — считаем успехом (идемпотентность)
						let srcExists = true;
						try {
							await fs.stat(absSrc);
						} catch {
							srcExists = false;
						}
						if (!srcExists) {
							try {
								await fs.stat(absDst);
								// уже перенесён ранее — продолжаем
							} catch {
								throw e;
							}
						} else {
							// Фолбэк: copy + unlink (межтомовый перенос)
							const buf = await fs.readFile(absSrc);
							await fs.writeFile(absDst, buf);
							await fs.unlink(absSrc);
						}
					}

					let csvPath = '';
					try {
						csvPath = await this.nasFilePreviewService.createPreviewCsv(absDst);
					} catch (e) {
						this.logger.debug?.(
							`CSV preview skipped/failed for ${finalName}: ${(e as Error).message}`,
						);
					}

					uploaded.push(pathJoin(baseFolder, relDir, finalName));

					if (csvPath) {
						try {
							const csvContent = await fs.readFile(csvPath, 'utf8');
							const indexes =
								await this.chatGptColumnDetectorService.detectIndexes(csvContent);
							results.push({
								email: data.from,
								filepath: absDst,
								columnIndexes: indexes,
							});
						} catch (e) {
							this.logger.debug?.(
								`ChatGPT detect skipped for ${finalName}: ${(e as Error).message}`,
							);
						}
					}
				} catch (e) {
					this.logger.error(
						`Move failed for ${p.relativePath}: ${(e as Error).message}`,
						(e as Error).stack,
					);
				}
			}
		}

		// Обратная совместимость: старый формат с base64
		if (
			(!data.attachmentPaths || data.attachmentPaths.length === 0) &&
			Array.isArray(data.attachments)
		) {
			for (const att of data.attachments) {
				try {
					const safeName = att.filename.replace(/[^\p{L}\p{N} ._-]/gu, '_');
					const fileName = `${Date.now()}_${safeName}`;
					const filePath = pathJoin(targetDir, fileName);
					const buf = Buffer.from(att.content, 'base64');
					await fs.writeFile(filePath, buf);

					try {
						await this.nasFilePreviewService.createPreviewCsv(filePath);
					} catch (e) {
						this.logger.debug?.(
							`CSV preview skipped/failed for ${fileName}: ${(e as Error).message}`,
						);
					}
					uploaded.push(pathJoin(baseFolder, relDir, fileName));
				} catch (e) {
					this.logger.error(
						`Legacy save failed for ${att.filename}: ${(e as Error).message}`,
						(e as Error).stack,
					);
				}
			}
		}

		this.logger.log(`Saved ${uploaded.length} files from ${data.from}`);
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
