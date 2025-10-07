import { Controller, Post, UploadedFile, UseInterceptors, Body, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import { UserEntity } from '@ets/service';
import { UploadPricelistFileDto } from './dto/upload-pricelist-file.dto';
import { PricelistFileService } from './pricelist-file.service';

@ApiTags('Pricelist Files')
@Controller('pricelist-files')
@UseGuards(AuthGuard)
export class PricelistFileController {
	constructor(private readonly pricelistFileService: PricelistFileService) {}

	@Post('upload')
	@UseInterceptors(FileInterceptor('file'))
	@ApiConsumes('multipart/form-data')
	@ApiBody({
		description: 'Upload pricelist file',
		type: 'multipart/form-data',
		schema: {
			type: 'object',
			properties: {
				file: {
					type: 'string',
					format: 'binary',
				},
				priceListId: {
					type: 'number',
				},
			},
		},
	})
	async uploadFile(
		@UploadedFile() file: any,
		@Body() uploadDto: UploadPricelistFileDto,
		@UserCtx() user: UserEntity,
	) {
		return this.pricelistFileService.uploadFile(file, uploadDto.priceListId, user.id);
	}
}
