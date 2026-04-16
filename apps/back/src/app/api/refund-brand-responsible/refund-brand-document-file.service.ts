import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import {
	FileEntity,
	RefundBrandResponsibleEntity,
	RefundBrandResponsibleService,
} from '@ets/service';
import { FileService } from '../file/file.service';

@Injectable()
export class RefundBrandDocumentFileService {
	private readonly logger = new Logger(RefundBrandDocumentFileService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly fileService: FileService,
		private readonly refundBrandResponsibleService: RefundBrandResponsibleService,
	) {}

	/**
	 * Multipart-загрузка: `public.file` в `uploads/refund-settings/`, id добавляется в `refund_brand_responsible.file_ids`.
	 */
	@CreateRequestContext()
	async uploadFile(
		file: { buffer?: Buffer; originalname?: string; mimetype?: string },
		refundBrandResponsibleId: number,
		userId: number,
	): Promise<FileEntity> {
		const refundBrandResponsible = await this.em.findOne(RefundBrandResponsibleEntity, {
			id: refundBrandResponsibleId,
		});
		if (!refundBrandResponsible) {
			throw new Error(`RefundBrandResponsible with id ${refundBrandResponsibleId} not found`);
		}

		if (!file.buffer || !Buffer.isBuffer(file.buffer)) {
			throw new Error('Invalid file buffer');
		}

		const mimeType = file.mimetype || 'application/octet-stream';
		const originalFilename = file.originalname || 'unnamed';

		const fileEntity = await this.fileService.uploadBuffer({
			buffer: file.buffer,
			originalFilename,
			mimeType,
			userId,
			subFolder: 'refund-settings',
		});

		await this.refundBrandResponsibleService.appendFileId(refundBrandResponsibleId, fileEntity.id);

		this.logger.log(
			`Refund brand file uploaded: fileId=${fileEntity.id}, responsibleId=${refundBrandResponsibleId}`,
		);

		return fileEntity;
	}
}
