import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, Matches } from 'class-validator';

export class UploadFileDto {
	@ApiProperty({ description: 'Имя файла' })
	@IsString()
	@IsNotEmpty()
	filename!: string;

	@ApiProperty({ description: 'MIME тип файла' })
	@IsString()
	@IsNotEmpty()
	mimeType!: string;

	@ApiProperty({ description: 'Base64 содержимое файла' })
	@IsString()
	@IsNotEmpty()
	base64!: string;

	@ApiProperty({
		description:
			'Подпапка для сохранения (например: loyalty). Для возвратов на сайте: refund_site_files → NAS uploads/refund/attachments/',
		required: false,
	})
	@IsOptional()
	@IsString()
	@Matches(/^[a-zA-Z0-9_-]+$/, { message: 'folder должен содержать только буквы, цифры, _ и -' })
	folder?: string;
}
