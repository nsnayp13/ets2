import {
	BadRequestException,
	Controller,
	ForbiddenException,
	Get,
	NotFoundException,
	Param,
	Req,
	Res,
	UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard } from '../../guards/auth.guard';
import { RefundRequestId, RefundRequestService, UserEntity } from '@ets/service';
import { RefundChatCustomerAttachmentsZipService } from './refund-chat-customer-attachments-zip.service';

const ASCII_FILENAME = 'refund_chat_customer_attachments.zip';
const UTF8_FILENAME = encodeURIComponent('Вложения_клиента_чат.zip');

@Controller('refund/chat')
@UseGuards(AuthGuard)
export class RefundChatCustomerAttachmentsController {
	constructor(
		private readonly zipService: RefundChatCustomerAttachmentsZipService,
		private readonly refundRequestService: RefundRequestService,
	) {}

	@Get(':refundRequestId/customer-attachments-zip')
	async downloadCustomerAttachmentsZip(
		@Param('refundRequestId') refundRequestIdParam: string,
		@Req() req: { user?: UserEntity },
		@Res() res: Response,
	): Promise<void> {
		if (!req.user?.id) {
			throw new ForbiddenException('Скачивание доступно только сотрудникам');
		}

		const refundRequestId = Number(refundRequestIdParam);
		if (!Number.isFinite(refundRequestId) || refundRequestId <= 0) {
			throw new BadRequestException('Некорректный идентификатор заявки');
		}

		const refund = (
			await this.refundRequestService.filter({ ids: [refundRequestId as RefundRequestId] })
		)[0];
		if (!refund) {
			throw new NotFoundException('Заявка не найдена или доступ запрещён');
		}

		const buffer = await this.zipService.buildCustomerChatAttachmentsZip(
			refundRequestId as RefundRequestId,
		);
		if (!buffer) {
			throw new NotFoundException('Нет вложений от клиента в переписке');
		}
		res.setHeader('Content-Type', 'application/zip');
		res.setHeader(
			'Content-Disposition',
			`attachment; filename="${ASCII_FILENAME}"; filename*=UTF-8''${UTF8_FILENAME}`,
		);
		res.send(buffer);
	}
}
