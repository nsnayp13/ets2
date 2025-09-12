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
	extname as pathExtname,
} from 'path';
import { NasFilePreviewService } from './nas-file-preview.service';
import { ChatGptColumnDetectorService, ColumnIndexes } from './chatgpt-column-detector.service';
import { randomUUID } from 'crypto';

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

	private async processOneFile(
		absFilePath: string,
		baseFolder: string,
		relDir: string,
		baseDir: string,
		email: string,
		uploaded: string[],
		results: {
			email: string;
			filepath: string;
			columnIndexes: ColumnIndexes;
			originalRows: number;
			jsonRows: number;
		}[],
	): Promise<void> {
		const finalName = pathBasename(absFilePath);
		let csvPath = '';
		try {
			csvPath = await this.nasFilePreviewService.createPreviewCsv(absFilePath);
		} catch (e) {
			this.logger.debug?.(
				`CSV preview skipped/failed for ${finalName}: ${(e as Error).message}`,
			);
		}

		uploaded.push(pathJoin(baseFolder, relDir, finalName));

		if (!csvPath) return;

		try {
			const csvContent = await fs.readFile(csvPath, 'utf8');
			const indexes = await this.chatGptColumnDetectorService.detectIndexes(csvContent);

			const jsonDir = pathJoin(baseDir, 'json');
			await fs.mkdir(jsonDir, { recursive: true });
			const baseNoExt = finalName.slice(0, finalName.length - pathExtname(finalName).length);
			const jsonPath = pathJoin(jsonDir, `${baseNoExt}.json`);

			const rows = await this.nasFilePreviewService.readAllRows(absFilePath);
			// Оставляем только непустые строки
			const nonEmptyAll = rows.filter(
				r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''),
			);
			// Удаляем первую непустую строку (заголовок)
			const dataRows = nonEmptyAll.length > 0 ? nonEmptyAll.slice(1) : [];
			const originalRowsCount = dataRows.length;

			// Фильтруем строки, в которых обязательные поля пустые
			const requiredIdx = [
				indexes.article,
				indexes.brand,
				indexes.name,
				indexes.qty,
				indexes.price,
			];
			const validRows = dataRows.filter(r =>
				requiredIdx.every(i => String(r[i] ?? '').trim() !== ''),
			);

			const toNumber = (val: unknown): number => {
				const s = String(val ?? '0')
					.replace(/[\s\u00A0]/g, '')
					.replace(',', '.');
				const n = Number(s);
				return Number.isFinite(n) ? n : 0;
			};
			const mapped = validRows.map(r => ({
				article: String(r[indexes.article]).trim(),
				brand: String(r[indexes.brand]).trim(),
				name: String(r[indexes.name]).trim(),
				qty: toNumber(r[indexes.qty]),
				price: toNumber(r[indexes.price]),
			}));
			await fs.writeFile(jsonPath, JSON.stringify(mapped), 'utf8');

			results.push({
				email,
				filepath: absFilePath,
				columnIndexes: indexes,
				originalRows: originalRowsCount,
				jsonRows: mapped.length,
			});
		} catch (e) {
			this.logger.debug?.(`ChatGPT detect skipped for ${finalName}: ${(e as Error).message}`);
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
			originalRows: number;
			jsonRows: number;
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
									data.from,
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
						data.from,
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
