import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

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
}
