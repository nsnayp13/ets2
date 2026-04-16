import {
	Controller,
	Post,
	UploadedFiles,
	UseInterceptors,
	Body,
	UseGuards,
	BadRequestException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import { UserEntity } from '@ets/service';
import { UploadRefundDocumentDto } from './dto/upload-refund-document.dto';
import { RefundBrandDocumentFileService } from './refund-brand-document-file.service';

// Разрешенные расширения файлов
const ALLOWED_EXTENSIONS = [
	'.txt',
	'.rtf',
	'.pdf',
	'.doc',
	'.docx',
	'.odt',
	'.pages',
	'.wps',
	'.wpd',
	'.xps',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

@ApiTags('Refund Brand Documents')
@Controller('refund/documents')
@UseGuards(AuthGuard)
export class RefundBrandDocumentFileController {
	constructor(private readonly refundBrandDocumentFileService: RefundBrandDocumentFileService) {}

	@Post('upload')
	@UseInterceptors(FilesInterceptor('files', 10)) // Максимум 10 файлов
	@ApiConsumes('multipart/form-data')
	@ApiBody({
		description: 'Upload refund brand document files',
		type: 'multipart/form-data',
		schema: {
			type: 'object',
			properties: {
				files: {
					type: 'array',
					items: {
						type: 'string',
						format: 'binary',
					},
				},
				refundBrandResponsibleId: {
					type: 'number',
				},
			},
		},
	})
	async uploadFiles(
		@UploadedFiles() files: any[],
		@Body() uploadDto: UploadRefundDocumentDto,
		@UserCtx() _user: UserEntity,
	) {
		if (!files || files.length === 0) {
			throw new BadRequestException('No files uploaded');
		}

		// Валидация файлов
		for (const file of files) {
			if (!file.originalname) {
				throw new BadRequestException('File name is required');
			}

			// Проверка расширения
			const ext = this.getFileExtension(file.originalname);
			if (!ALLOWED_EXTENSIONS.includes(ext.toLowerCase())) {
				throw new BadRequestException(
					`File type not allowed: ${ext}. Allowed types: ${ALLOWED_EXTENSIONS.join(', ')}`,
				);
			}

			// Проверка размера
			if (file.size > MAX_FILE_SIZE) {
				throw new BadRequestException(
					`File ${file.originalname} is too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`,
				);
			}
		}

		// Загружаем файлы с обработкой частичных ошибок
		const results = [];
		const errors = [];

		for (const file of files) {
			try {
				const result = await this.refundBrandDocumentFileService.uploadFile(
					file,
					uploadDto.refundBrandResponsibleId,
					_user.id,
				);
				results.push(result);
			} catch (error) {
				errors.push({
					fileName: file.originalname,
					error: (error as Error).message,
				});
			}
		}

		// Если все файлы не загрузились
		if (results.length === 0) {
			throw new BadRequestException(
				`Failed to upload all files: ${errors.map(e => `${e.fileName}: ${e.error}`).join('; ')}`,
			);
		}

		// Если есть частичные ошибки, возвращаем предупреждение

		return {
			success: true,
			message: `Successfully uploaded ${results.length} of ${files.length} file(s)`,
			documents: results.map(doc => ({
				id: doc.id,
				fileName: doc.filename,
				filePath: doc.filepath,
			})),
			errors: errors.length > 0 ? errors : undefined,
		};
	}

	private getFileExtension(filename: string): string {
		const lastDot = filename.lastIndexOf('.');
		return lastDot !== -1 ? filename.substring(lastDot) : '';
	}
}
