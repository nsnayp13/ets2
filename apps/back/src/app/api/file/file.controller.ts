import { Controller, Post, Put, Get, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiConsumes, ApiBody, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import { UserEntity } from '@ets/service';
import { FileService } from './file.service';
import { UploadFileDto } from './dto/upload-file.dto';

@ApiTags('Files')
@Controller('files')
@UseGuards(AuthGuard)
export class FileController {
	constructor(private readonly fileService: FileService) {}

	@Post('upload')
	@ApiOperation({ summary: 'Загрузить файл (изображение) в base64' })
	@ApiConsumes('application/json')
	@ApiBody({ type: UploadFileDto })
	async uploadFile(@Body() uploadDto: UploadFileDto, @UserCtx() user: UserEntity) {
		return this.fileService.uploadFile(uploadDto, user.id);
	}

	@Get(':id')
	@ApiOperation({ summary: 'Получить файл по ID' })
	async getFile(@Param('id') id: number, @UserCtx() _user: UserEntity) {
		return this.fileService.getFileById(id);
	}

	@Put(':id')
	@ApiOperation({ summary: 'Обновить файл (изображение) в base64' })
	@ApiConsumes('application/json')
	async updateFile(
		@Param('id') id: number,
		@Body() updateDto: { base64: string },
		@UserCtx() user: UserEntity,
	) {
		return this.fileService.updateFile(id, updateDto.base64, user.id);
	}
}
