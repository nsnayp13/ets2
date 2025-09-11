import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import { promises as fs } from 'node:fs';
import { join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { randomUUID } from 'crypto';
import { NasFilePreviewService } from './nas-file-preview.service';

type AttachmentDto = {
	filename: string;
	content: string; // base64
	contentType: string;
};

@Processor(BULL_QUEUES.EMAIL_ATTACHMENTS)
export class EmailAttachmentProcessor extends WorkerHost {
	private readonly logger = new Logger(EmailAttachmentProcessor.name);

	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly nasFilePreviewService: NasFilePreviewService,
	) {
		super();
	}

	async process(
		job: Job<{ from: string; uid?: number; attachments: AttachmentDto[] }>,
	): Promise<any> {
		this.logger.debug?.(
			`Job received id=${job.id} name=${job.name} attachments=${job.data.attachments?.length ?? 0}`,
		);
		switch (job.name) {
			case BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE:
				return this.handleSave(job.data);
			default:
				throw new Error(`Unknown job: ${job.name}`);
		}
	}

	private async handleSave(data: { from: string; uid?: number; attachments: AttachmentDto[] }) {
		// Базовая директория: абсолютный FOLDER_NAS или относительный к process.cwd()
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);

		// Упрощённая структура: <FOLDER_NAS>/email_attachments
		const relDir = 'email_attachments';
		const targetDir = pathJoin(baseDir, relDir);
		this.logger.log(`NAS path: baseDir=${baseDir} relDir=${relDir} targetDir=${targetDir}`);

		await fs.mkdir(targetDir, { recursive: true });

		const uploaded: string[] = [];
		for (const att of data.attachments) {
			try {
				const safeName = att.filename.replace(/[^\p{L}\p{N} ._-]/gu, '_');
				const timestamp = Date.now();
				const uidPart = data.uid ? `${data.uid}_` : '';
				const fileName = `${uidPart}${timestamp}_${randomUUID()}_${safeName}`;
				const filePath = pathJoin(targetDir, fileName);
				const buf = Buffer.from(att.content, 'base64');

				this.logger.debug?.(`Saving ${fileName} (bytes=${buf.byteLength})`);
				await fs.writeFile(filePath, buf);

				try {
					const stat = await fs.stat(filePath);
					this.logger.debug?.(`Saved ${fileName} (size=${stat.size})`);
				} catch {
					this.logger.warn(`stat failed for ${fileName}`);
				}

				// генерируем CSV-превью (если поддерживается)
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
					`Local save failed for attachment ${att.filename}: ${(e as Error).message}`,
					(e as Error).stack,
				);
			}
		}

		this.logger.log(`Saved ${uploaded.length} files from ${data.from}`);
		return { uploaded, from: data.from };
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
