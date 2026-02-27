import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { BitrixService } from '../bitrix/bitrix.service';
import { RefundRequestChatMessageService } from './refund-request-chat-message.service';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestChatMessageEntity } from './refund-request-chat-message.entity';
import { RefundRequestProductsEntity } from './refund-request-products.entity';
import { RefundRequestStatusEntity } from './refund-request-status.entity';
import { FileEntity } from '../file/file.entity';
import {
	Bitrix24Config,
	BitrixDealCategory,
	REFUND_DEAL_STAGE_TO_STATUS,
} from '@ets/config';

@Injectable()
export class RefundRequestBitrixService {
	private readonly logger = new Logger(RefundRequestBitrixService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
		private readonly chatMessageService: RefundRequestChatMessageService,
		private readonly bitrix24Config: Bitrix24Config,
	) {}

	async createDealAndChat(refundRequestId: number): Promise<{ chatId: string }> {
		const refundRequest = await this.em.findOneOrFail(RefundRequestEntity, { id: refundRequestId } as any, {
			populate: ['contractor', 'customer', 'status', 'reason'],
		});

		const chatId = refundRequest.uuid!;

		refundRequest.bitrix = { chatId };
		await this.em.flush();

		const connectorId = this.bitrix24Config.refundConnectorId;
		const lineId = this.bitrix24Config.refundOpenLineId;

		const userDisplayName = [refundRequest.customer?.email ?? refundRequest.contactFullName, `#rr${refundRequest.id}`]
			.filter(Boolean)
			.join(' ');

		const sendResult = await this.bitrixService.sendConnectorMessages({
			connectorId,
			lineId,
			messages: [
				{
					user: {
						id: `customer_${refundRequest.id}`,
						name: userDisplayName,
					},
					message: {
						id: `init_${chatId}`,
						date: Math.floor(Date.now() / 1000),
						text: `Новая заявка на возврат #${refundRequest.documentNumber || refundRequest.id}.\nКонтрагент: ${refundRequest.contractor?.name || '—'}\nПричина: ${refundRequest.reason?.name || '—'}`,
						disable_crm: 'Y', 
					},
					chat: {
						id: chatId,
						name: `Возврат #${refundRequest.documentNumber || refundRequest.id}`,
					},
				},
			],
		});

		const bitrixChatId = this.extractBitrixChatIdFromSendResult(sendResult);
		if (bitrixChatId != null) {
			try {
				await this.bitrixService.createLeadFromOpenLineChat(bitrixChatId);
				this.logger.log(
					`Linked open line chat ${bitrixChatId} to CRM lead for refund request ${refundRequestId}`,
				);
			} catch (err) {
				this.logger.warn(
					`Failed to create lead from open line chat ${bitrixChatId}: ${err}`,
				);
			}
		} else {
			this.logger.warn(
				`Could not extract Bitrix CHAT_ID from imconnector.send.messages response, skip imopenlines.crm.lead.create. Response structure: ${JSON.stringify(sendResult)}`,
			);
		}

		this.logger.log(
			`Created chat ${chatId} for refund request ${refundRequestId} (deal will be linked on ONCRMDEALUPDATE with #rr${refundRequestId} in title)`,
		);

		return { chatId };
	}

	async sendMessageToBitrix(messageId: number, refundRequestId: number): Promise<void> {
		const message = await this.em.findOneOrFail(RefundRequestChatMessageEntity, { id: messageId } as any);
		const refundRequest = await this.em.findOneOrFail(RefundRequestEntity, { id: refundRequestId } as any, {
			populate: ['customer'],
		});

		if (!refundRequest.bitrix?.chatId) {
			this.logger.warn(
				`Refund request ${refundRequestId} has no bitrix chat, skipping message ${messageId}`,
			);
			return;
		}

		const connectorId = this.bitrix24Config.refundConnectorId;
		const lineId = this.bitrix24Config.refundOpenLineId;

		const files: Array<{ url: string; name: string }> = [];
		if (message.fileIds?.length) {
			for (const fileId of message.fileIds) {
				try {
					const file = await this.em.findOne(FileEntity, fileId);
					if (file) {
						files.push({
							url: this.getPublicFileUrl(file),
							name: file.filename,
						});
					}
				} catch (err) {
					this.logger.warn(`Failed to resolve file ${fileId}: ${err}`);
				}
			}
		}

		await this.bitrixService.sendConnectorMessages({
			connectorId,
			lineId,
			messages: [
				{
					user: {
						id: `customer_${refundRequest.id}`,
						name: refundRequest.contactFullName,
					},
					message: {
						id: String(messageId),
						date: Math.floor(message.dateCreate.getTime() / 1000),
						text: message.text,
						...(files.length > 0 ? { files } : {}),
					},
					chat: { id: refundRequest.bitrix.chatId },
				},
			],
		});

		this.logger.log(`Sent message ${messageId} to Bitrix chat ${refundRequest.bitrix.chatId}`);
	}

	async processIncomingMessage(payload: {
		connector: string;
		line: string;
		messages: Array<{
			im: { chat_id: number; message_id: number };
			message: { text?: string; files?: any[] };
			chat: { id: string };
		}>;
	}): Promise<void> {
		const connectorId = this.bitrix24Config.refundConnectorId;
		const lineId = this.bitrix24Config.refundOpenLineId;

		for (const msg of payload.messages) {
			const refundRequest = await this.em.findOne(RefundRequestEntity, { uuid: msg.chat.id });
			if (!refundRequest) {
				this.logger.warn(`No refund request found for chat.id=${msg.chat.id}`);
				continue;
			}

			const bitrixMsgId = String(msg.im.message_id);
			const existing = await this.em.findOne(RefundRequestChatMessageEntity, {
				bitrixMessageId: bitrixMsgId,
			});
			if (existing) {
				this.logger.debug(`Duplicate message ${bitrixMsgId}, skipping`);
				continue;
			}

			const savedMessage = await this.chatMessageService.sendMessage({
				refundRequestId: refundRequest.id,
				text: msg.message.text || '',
				userType: 'manager',
				userId: 0,
			});

			savedMessage.bitrixMessageId = bitrixMsgId;
			await this.em.flush();

			await this.bitrixService.sendConnectorDeliveryStatus({
				connectorId,
				lineId,
				messages: [
					{
						im: { chat_id: msg.im.chat_id, message_id: msg.im.message_id },
						message: { id: [msg.im.message_id] },
						chat: { id: msg.chat.id },
					},
				],
			});

			this.logger.log(
				`Processed incoming message ${bitrixMsgId} for refund ${refundRequest.id}`,
			);
		}
	}

	/** Шаблон в названии сделки: #rr<refundRequestId> — по нему связываем сделку с заявкой на возврат */
	private static readonly DEAL_TITLE_REFUND_PATTERN = /#rr(\d+)/i;

	/** Сумма возврата по позициям заявки (priceFromDocument * qty). */
	private async getRefundTotalAmount(refundRequestId: number): Promise<number> {
		const products = await this.em.find(
			RefundRequestProductsEntity,
			{ refundRequest: { id: refundRequestId } } as any,
			{ fields: ['priceFromDocument', 'qty'] },
		);
		return products.reduce((sum, p) => sum + p.priceFromDocument * p.qty, 0);
	}

	async processDealStageChange(webhookPayload: Record<string, unknown>): Promise<void> {
		const dealId = String(
			(webhookPayload as any)?.data?.FIELDS?.ID || (webhookPayload as any)?.ID || '',
		);
		if (!dealId) {
			this.logger.warn('Deal stage change webhook missing deal ID');
			return;
		}

		const deal = await this.bitrixService.getDealById(dealId);
		if (!deal) {
			this.logger.warn(`Deal ${dealId} not found in Bitrix`);
			return;
		}

		if (Number(deal.CATEGORY_ID) !== BitrixDealCategory.REFUND_REQUESTS) {
			return;
		}

		const title = (deal.TITLE || '').toString();
		const match = title.match(RefundRequestBitrixService.DEAL_TITLE_REFUND_PATTERN);
		const refundRequestIdFromTitle = match ? parseInt(match[1], 10) : null;

		let refundRequest: RefundRequestEntity | null = null;

		if (refundRequestIdFromTitle != null && !Number.isNaN(refundRequestIdFromTitle)) {
			refundRequest = await this.em.findOne(
				RefundRequestEntity,
				{ id: refundRequestIdFromTitle } as any,
				{ populate: ['status'] },
			);
		}

		if (!refundRequest) {
			refundRequest = await this.em.findOne(
				RefundRequestEntity,
				{ bitrix: { $contains: { dealId } } } as any,
				{ populate: ['status'] },
			);
		}

		if (!refundRequest) {
			this.logger.warn(
				`No refund request found for deal ${dealId} (title="${title}", no #rr<id> match or existing bitrix.dealId)`,
			);
			return;
		}

		if (!refundRequest.bitrix?.dealId) {
			refundRequest.bitrix = { ...(refundRequest.bitrix || {}), dealId };
			await this.em.flush();
			this.logger.log(`Linked deal ${dealId} to refund request ${refundRequest.id} (title contained #rr${refundRequest.id})`);
		}

		const opportunity = await this.getRefundTotalAmount(refundRequest.id);
		if (typeof opportunity === 'number' && opportunity > 0) {
			try {
				await this.bitrixService.updateDeal(dealId, {
					fields: { OPPORTUNITY: opportunity },
				});
				this.logger.log(`Updated deal ${dealId} OPPORTUNITY to ${opportunity} for refund ${refundRequest.id}`);
			} catch (err) {
				this.logger.warn(`Failed to update deal ${dealId} OPPORTUNITY: ${err}`);
			}
		}

		const stageId = deal.STAGE_ID;
		const newStatusId = REFUND_DEAL_STAGE_TO_STATUS[stageId];
		if (newStatusId == null) {
			this.logger.warn(`Unknown stage ${stageId} for deal ${dealId}`);
			return;
		}

		if (refundRequest.status?.id === newStatusId) {
			return;
		}

		refundRequest.status = this.em.getReference(RefundRequestStatusEntity, newStatusId);
		await this.em.flush();

		this.logger.log(
			`Updated refund ${refundRequest.id} status to ${newStatusId} from deal ${dealId} stage ${stageId}`,
		);
	}

	async downloadAndSaveAttachment(
		fileUrl: string,
		fileName: string,
		refundRequestId: number,
		messageId: number,
	): Promise<number> {
		const response = await fetch(fileUrl);
		if (!response.ok) {
			throw new Error(`Failed to download file from Bitrix: ${response.status}`);
		}

		const buffer = Buffer.from(await response.arrayBuffer());
		const ext = fileName.split('.').pop() || 'bin';
		const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
		const relativePath = `uploads/refund-attachments/${uniqueName}`;

		const fs = await import('fs/promises');
		const path = await import('path');
		const fullDir = path.join(process.cwd(), 'nas', 'uploads', 'refund-attachments');
		await fs.mkdir(fullDir, { recursive: true });
		await fs.writeFile(path.join(fullDir, uniqueName), buffer);

		const file = new FileEntity();
		file.filename = fileName;
		file.filepath = relativePath;
		file.mimeType = this.guessMimeType(ext);
		file.saved = true;
		await this.em.persistAndFlush(file);

		const message = await this.em.findOne(RefundRequestChatMessageEntity, messageId);
		if (message) {
			message.fileIds = [...(message.fileIds || []), file.id];
			await this.em.flush();
		}

		this.logger.log(`Downloaded and saved attachment ${file.id} from Bitrix for refund ${refundRequestId}`);
		return file.id;
	}

	/**
	 * Извлекает внутренний CHAT_ID Битрикс24 из ответа imconnector.send.messages.
	 * Документация: «значения созданных ID чата и ID диалога возвращаются в результате».
	 */
	private extractBitrixChatIdFromSendResult(result: unknown): number | null {
		if (result == null) return null;
		const n = (v: unknown): number | null =>
			typeof v === 'number' && !Number.isNaN(v) ? v : null;
		// массив: первый элемент с chat_id / CHAT_ID
		if (Array.isArray(result) && result.length > 0) {
			const first = result[0];
			if (first && typeof first === 'object') {
				const id =
					(first as any).chat_id ?? (first as any).CHAT_ID ?? (first as any).im?.chat_id;
				const num = n(id);
				if (num != null) return num;
			}
		}
		// объект: chat_id / CHAT_ID в корне или в первом ключе
		if (typeof result === 'object' && !Array.isArray(result)) {
			const r = result as Record<string, unknown>;
			const rootId = (r as any).chat_id ?? (r as any).CHAT_ID;
			const num = n(rootId);
			if (num != null) return num;
			const keys = Object.keys(r).filter((k) => /^\d+$/.test(k));
			if (keys.length > 0) {
				const first = r[keys[0]];
				if (first && typeof first === 'object') {
					const id = (first as any).chat_id ?? (first as any).CHAT_ID;
					return n(id);
				}
			}
		}
		return null;
	}

	private getPublicFileUrl(file: FileEntity): string {
		return `https://etsgroup.ru/${file.filepath}`;
	}

	private guessMimeType(ext: string): string {
		const map: Record<string, string> = {
			jpg: 'image/jpeg',
			jpeg: 'image/jpeg',
			png: 'image/png',
			gif: 'image/gif',
			pdf: 'application/pdf',
			doc: 'application/msword',
			docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
			xls: 'application/vnd.ms-excel',
			xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
		};
		return map[ext.toLowerCase()] || 'application/octet-stream';
	}
}
