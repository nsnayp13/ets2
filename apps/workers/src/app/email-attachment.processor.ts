import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { BULL_JOBS_EVENTS, BULL_QUEUES } from '@ets/config';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import { promises as fs } from 'node:fs';
import { existsSync } from 'node:fs';
import { join as pathJoin, resolve as pathResolve } from 'path';

type AttachmentDto = {
	filename: string;
	content: string; // base64
	contentType: string;
};

@Processor(BULL_QUEUES.EMAIL_ATTACHMENTS)
export class EmailAttachmentProcessor extends WorkerHost {
	private readonly logger = new Logger(EmailAttachmentProcessor.name);

	constructor(private readonly coreConfig: CoreConfig) {
		super();
	}

	async process(job: Job<{ from: string; attachments: AttachmentDto[] }>): Promise<any> {
		this.logger.debug?.(
			`Job received id=${job.id} name=${job.name} attachments=${job.data.attachments?.length ?? 0}`,
		);
		switch (job.name) {
			case BULL_JOBS_EVENTS.EMAIL_ATTACHMENT_SAVE:
				return this.handleSave(
					job.data as { from: string; uid?: number; attachments: AttachmentDto[] },
				);
			default:
				throw new Error(`Unknown job: ${job.name}`);
		}
	}

	private async handleSave(data: { from: string; attachments: AttachmentDto[] }) {
		// Найдём корень репозитория по наличию nx.json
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

		const repoRoot = findRepoRoot(__dirname);
		// Сохраняем локально: <repo-root>/<FOLDER_NAS>/<sender>/<YYYY-MM-DD>
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathJoin(repoRoot, baseFolder);

		const deriveSenderFolder = (fromText: string): string => {
			const text = (fromText || '').trim();
			const m = text.match(/"?([^"<]*)"?\s*<([^>]+)>/);
			const raw = (m && (m[1] || m[2])) || text || 'unknown';
			const normalized = raw.replace(/\s+/g, ' ').trim();
			const safe = normalized.replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 80);
			return safe || 'unknown';
		};

		const pad2 = (n: number): string => n.toString().padStart(2, '0');
		const now = new Date();
		const dateFolder = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
		const senderFolder = deriveSenderFolder(data.from);

		const baseRel = pathJoin(senderFolder, dateFolder);
		const relDir = (data as any).uid ? pathJoin(baseRel, String((data as any).uid)) : baseRel;
		const targetDir = pathJoin(baseDir, relDir);
		this.logger.debug?.(`Local save dir=${targetDir}`);

		await fs.mkdir(targetDir, { recursive: true });

		const uploaded: string[] = [];
		for (const att of data.attachments) {
			try {
				const safeName = att.filename.replace(/[^a-zA-Z0-9_.-]/g, '_');
				const timestamp = Date.now();
				const fileName = `${timestamp}_${safeName}`;
				const filePath = pathJoin(targetDir, fileName);
				const buf = Buffer.from(att.content, 'base64');

				this.logger.debug?.(`Saving ${fileName} (bytes=${buf.byteLength})`);
				await fs.writeFile(filePath, buf);

				// Проверка размера записанного файла
				try {
					const stat = await fs.stat(filePath);
					this.logger.debug?.(`Saved ${fileName} (size=${stat.size})`);
				} catch {
					this.logger.warn(`stat failed for ${fileName}`);
				}

				// Сохраняем относительный путь внутри FOLDER_NAS для удобства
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
