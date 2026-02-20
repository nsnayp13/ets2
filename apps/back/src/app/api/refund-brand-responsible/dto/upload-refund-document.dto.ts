import { IsInt, IsNotEmpty, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UploadRefundDocumentDto {
	@ApiProperty({ description: 'ID ответственного за бренд', example: 1 })
	@Type(() => Number)
	@IsInt()
	@IsNotEmpty()
	@Min(1)
	refundBrandResponsibleId: number;
}
