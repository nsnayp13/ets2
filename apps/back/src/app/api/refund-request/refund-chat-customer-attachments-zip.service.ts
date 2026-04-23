import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import archiver from 'archiver';
import { basename, join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { promises as fs } from 'node:fs';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { CoreConfig } from '@ets/config';
import { RefundRequestChatMessageEntity, RefundRequestId } from '@ets/service';
import { FileService } from '../file/file.service';

@Injectable()
export class RefundChatCustomerAttachmentsZipService {
	private readonly logger = new Logger(RefundChatCustomerAttachmentsZipService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly fileService: FileService,
		private readonly coreConfig: CoreConfig,
	) {}

	/** `null`, если у сообщений клиента нет ни одного читаемого вложения. */
	async buildCustomerChatAttachmentsZip(refundRequestId: RefundRequestId): Promise<Buffer | null> {
		const messages = await this.em.find(
			RefundRequestChatMessageEntity,
			{ refundRequest: { id: refundRequestId }, userType: 'customer' },
			{ populate: ['attachments'], orderBy: { dateCreate: 'asc', id: 'asc' } },
		);

		const entries: Array<{ name: string; buffer: Buffer }> = [];
		const usedNames = new Set<string>();

		for (const msg of messages) {
			if (msg.fileIds?.length) {
				for (const fileId of msg.fileIds) {
					const read = await this.fileService.readFileBufferById(fileId);
					if (read) {
						entries.push({
							name: this.allocUniqueZipName(
								`msg${msg.id}_file${fileId}_${this.safeZipBasename(read.filename)}`,
								usedNames,
							),
							buffer: read.buffer,
						});
					}
				}
			}

			if (msg.attachments?.isInitialized()) {
				for (const att of msg.attachments.getItems()) {
					const buf = await this.readLegacyFile(att.filepath);
					if (buf) {
						entries.push({
							name: this.allocUniqueZipName(
								`msg${msg.id}_legacy_${this.safeZipBasename(att.filename)}`,
								usedNames,
							),
							buffer: buf,
						});
					}
				}
			}
		}

		if (entries.length === 0) {
			return null;
		}

		return this.zipBuffers(entries);
	}

	private async zipBuffers(entries: Array<{ name: string; buffer: Buffer }>): Promise<Buffer> {
		const archive = archiver('zip', { zlib: { level: 6 } });
		const passthrough = new PassThrough();
		const chunks: Buffer[] = [];
		passthrough.on('data', (chunk: Buffer) => chunks.push(chunk));
		archive.on('error', err => {
			this.logger.error(`ZIP (refund chat): ${err.message}`, err.stack);
			passthrough.destroy(err);
		});
		archive.pipe(passthrough);
		for (const e of entries) {
			archive.append(e.buffer, { name: e.name });
		}
		const waitStream = finished(passthrough);
		await archive.finalize();
		await waitStream;
		return Buffer.concat(chunks);
	}

	private allocUniqueZipName(base: string, used: Set<string>): string {
		let name = this.safeZipBasename(base);
		if (!name) {
			name = 'file';
		}
		if (!used.has(name)) {
			used.add(name);
			return name;
		}
		let i = 2;
		const dot = name.lastIndexOf('.');
		const stem = dot > 0 ? name.slice(0, dot) : name;
		const ext = dot > 0 ? name.slice(dot) : '';
		let candidate = `${stem}_${i}${ext}`;
		while (used.has(candidate)) {
			i++;
			candidate = `${stem}_${i}${ext}`;
		}
		used.add(candidate);
		return candidate;
	}

	private safeZipBasename(name: string): string {
		const n = basename(name.replace(/\\/g, '/'))
			.replace(/[/\\]/g, '_')
			.trim();
		return n.replace(/[^\p{L}\p{N}._\- ()\[\]]+/gu, '_').slice(0, 180) || 'file';
	}

	private async readLegacyFile(storedPath: string): Promise<Buffer | null> {
		try {
			const full = this.resolveNasPath(storedPath);
			return await fs.readFile(full);
		} catch (e) {
			this.logger.warn(
				`Legacy chat attachment unreadable: ${storedPath} — ${e instanceof Error ? e.message : String(e)}`,
			);
			return null;
		}
	}

	private resolveNasPath(storedPath: string): string {
		if (pathIsAbsolute(storedPath)) {
			return storedPath;
		}
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);
		return pathJoin(baseDir, storedPath);
	}
}
