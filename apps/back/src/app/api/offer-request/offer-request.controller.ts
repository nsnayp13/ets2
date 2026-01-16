import {
	Controller,
	Post,
	Body,
	UseGuards,
	UseInterceptors,
	UploadedFile,
	BadRequestException,
	Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx } from '../../decorators/context.decorator';
import { AccountEntity, OfferRequestService, OfferRequestAIService } from '@ets/service';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString } from 'class-validator';

/**
 * DTO для отправки сообщения в проценку
 */
export class SendOfferRequestMessageDto {
	@Transform(({ value }) => parseInt(value, 10))
	@IsInt()
	offerRequestId: number;

	@IsOptional()
	@IsString()
	text?: string;
}

/**
 * REST контроллер для работы с проценками
 * Используется для операций, требующих загрузки файлов
 */
@ApiTags('offer-request')
@Controller('api/offer-request')
@UseGuards(AuthGuard)
export class OfferRequestController {
	private readonly logger = new Logger(OfferRequestController.name);

	constructor(
		private readonly offerRequestService: OfferRequestService,
		private readonly offerRequestAIService: OfferRequestAIService,
	) {}

	/**
	 * Отправить сообщение в проценку с поддержкой файлов
	 *
	 * @description
	 * REST endpoint для отправки сообщений с файлами (аудио/фото).
	 * Обрабатывает текст, аудио и изображения через AI.
	 */
	@Post('send-message')
	@UseInterceptors(FileInterceptor('file'))
	@ApiOperation({ summary: 'Отправить сообщение в проценку' })
	@ApiConsumes('multipart/form-data')
	@ApiBody({
		schema: {
			type: 'object',
			properties: {
				offerRequestId: { type: 'number' },
				text: { type: 'string' },
				file: {
					type: 'string',
					format: 'binary',
					description: 'Аудио или изображение',
				},
			},
			required: ['offerRequestId'],
		},
	})
	async sendMessage(
		@Body() dto: SendOfferRequestMessageDto,
		@UploadedFile() file: any | undefined,
		@AccountCtx() account: AccountEntity,
	): Promise<{ response: string }> {
		this.logger.log(
			`Sending message to offer request ${dto.offerRequestId} (type: ${typeof dto.offerRequestId}), text: ${dto.text ? 'yes' : 'no'}, file: ${file ? 'yes' : 'no'}`,
		);

		// Валидация offerRequestId
		if (!dto.offerRequestId || isNaN(dto.offerRequestId)) {
			throw new BadRequestException('Invalid offerRequestId');
		}

		// Проверка прав доступа
		const offerRequest = await this.offerRequestService.getById(dto.offerRequestId);
		if (!offerRequest || offerRequest.account.id !== account.id) {
			throw new BadRequestException('Offer request not found or access denied');
		}

		// Обработка файла
		let audioFile: { buffer: Buffer; mimeType: string } | undefined;
		let imageFile: { buffer: Buffer; mimeType: string } | undefined;

		if (file) {
			if (file.mimetype.startsWith('audio/')) {
				audioFile = {
					buffer: file.buffer,
					mimeType: file.mimetype,
				};
			} else if (file.mimetype.startsWith('image/')) {
				imageFile = {
					buffer: file.buffer,
					mimeType: file.mimetype,
				};
			} else {
				throw new BadRequestException(
					'Unsupported file type. Only audio and images are allowed.',
				);
			}
		}

		// Сохраняем сообщение пользователя и отправляем pubsub (быстро)
		const userMessageEntity = await this.offerRequestAIService.saveUserMessage({
			offerRequestId: dto.offerRequestId,
			accountId: account.id,
			text: dto.text,
			audioFile,
			imageFile,
		});

		// Обработку GPT запускаем в фоне (fire-and-forget)
		this.offerRequestAIService
			.processAIResponse({
				offerRequestId: dto.offerRequestId,
				accountId: account.id,
				userMessage: userMessageEntity.content,
				userMessageId: userMessageEntity.id,
				imageAttachmentUrl:
					userMessageEntity.attachmentType === 'image'
						? userMessageEntity.attachmentUrl
						: undefined,
			})
			.catch(error => {
				this.logger.error(
					`Error processing AI response for offer request ${dto.offerRequestId}:`,
					error,
				);
			});

		this.logger.log(
			`Saved user message for offer request ${dto.offerRequestId}, AI processing started in background`,
		);

		// Сразу возвращаем ответ клиенту
		return { response: 'Message sent' };
	}
}
