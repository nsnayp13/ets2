import {
	Controller,
	Post,
	UploadedFiles,
	UseInterceptors,
	UseGuards,
	BadRequestException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { extname } from 'path';
import { AuthGuard } from '../../guards/auth.guard';
import { RefundAttachmentUploadService, UploadedFileRef } from './refund-attachment-upload.service';

const ALLOWED_EXTENSIONS = [
	'.pdf',
	'.jpg',
	'.jpeg',
	'.png',
	'.gif',
	'.webp',
	'.doc',
	'.docx',
	'.xls',
	'.xlsx',
	'.zip',
	'.rar',
	'.txt',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_FILES = 20;

@Controller('refund/attachments')
@UseGuards(AuthGuard)
export class RefundAttachmentUploadController {
	constructor(private readonly uploadService: RefundAttachmentUploadService) {}

	@Post('upload')
	@UseInterceptors(FilesInterceptor('files', MAX_FILES))
	async upload(
		@UploadedFiles() files: UploadedFileRef[],
	): Promise<{ files: Array<{ id: string; fileName: string }> }> {
		if (!files?.length) {
			throw new BadRequestException('Файлы не переданы');
		}
		for (const file of files) {
			const ext = extname(file.originalname || '').toLowerCase();
			if (!ALLOWED_EXTENSIONS.includes(ext)) {
				throw new BadRequestException(
					`Недопустимый тип файла: ${ext}. Разрешены: ${ALLOWED_EXTENSIONS.join(', ')}`,
				);
			}
			if (file.size > MAX_FILE_SIZE) {
				throw new BadRequestException(
					`Файл ${file.originalname} превышает ${MAX_FILE_SIZE / 1024 / 1024} МБ`,
				);
			}
		}
		const results = await this.uploadService.saveFiles(files);
		return { files: results };
	}
}
