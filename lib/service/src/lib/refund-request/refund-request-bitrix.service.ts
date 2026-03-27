import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { BitrixService } from '../bitrix/bitrix.service';
import { RefundRequestChatMessageService } from './refund-request-chat-message.service';
import { RefundRequestEntity } from './refund-request.entity';
import { RefundRequestId } from './refund-request-id.type';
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

	async createDealAndChat(refundRequestId: RefundRequestId): Promise<{
		chatId: string;
		imopenlinesLeadCreate: {
			sent: { CHAT_ID: number; CONNECTOR: string; LINE: string };
			success: boolean;
			error?: string;
			leadId?: number;
			dealId?: number;
			operatorAnswerBefore?: boolean;
			bitrixCurrentUser?: { ID: string; NAME?: string; LAST_NAME?: string; EMAIL?: string };
			rawCrmLeadCreateResult?: unknown;
			rawDialogGetResult?: Record<string, unknown> | null;
		} | {
			skipped: true;
			reason: string;
			sendMessagesResponse: unknown;
		};
	}> {
		const refundRequest = await this.em.findOneOrFail(RefundRequestEntity, { id: refundRequestId } as any, {
			populate: [
				'contractor',
				'customer',
				'status',
				'reason',
				'customer.clientAccount',
				'customer.clientAccount.client',
				'customer.clientAccount.client.company',
				'customer.clientAccount.client.department',
				'customer.clientAccount.client.responsible',
			],
		});

		const chatId = refundRequest.uuid!;

		refundRequest.bitrix = { chatId };
		await this.em.flush();

		const connectorId = this.bitrix24Config.refundConnectorId;
		const lineId = this.bitrix24Config.refundOpenLineId;

		const userName = refundRequest.customer?.email ?? refundRequest.contactFullName ?? '';

		// Раньше передавали disable_crm: 'Y' — отключал автопривязку чата к CRM (Bitrix не создавал лид сам).
		// Лид создаём мы через imopenlines.crm.lead.create. Убрали disable_crm, чтобы Bitrix корректно связывал чат с лидом/сделкой (кнопка «чат» в сделке открывала нужный чат).
		const sendResult = await this.bitrixService.sendConnectorMessages({
			connectorId,
			lineId,
			messages: [
				{
					user: {
						id: `customer_${refundRequest.customer.id}`,
						name: userName,
					},
					message: {
						id: `init_${chatId}`,
						date: Math.floor(Date.now() / 1000),
						text: `Новая заявка на возврат #${refundRequest.documentNumber || refundRequest.id}.\nКонтрагент: ${refundRequest.contractor?.title || '—'}\nПричина: ${refundRequest.reason?.name || '—'}`,
					},
					chat: {
						id: chatId,
						name: `Возврат #${refundRequest.documentNumber || refundRequest.id}`,
					},
				},
			],
		});

		const bitrixChatId = this.extractBitrixChatIdFromSendResult(sendResult);
		let imopenlinesLeadCreate: {
			sent: { CHAT_ID: number; CONNECTOR: string; LINE: string };
			success: boolean;
			error?: string;
			leadId?: number;
			dealId?: number;
			operatorAnswerBefore?: boolean;
			bitrixCurrentUser?: { ID: string; NAME?: string; LAST_NAME?: string; EMAIL?: string };
			/** Сырой ответ imopenlines.crm.lead.create */
			rawCrmLeadCreateResult?: unknown;
			/** Сырой ответ imopenlines.dialog.get (после создания лида) */
			rawDialogGetResult?: Record<string, unknown> | null;
		} | {
			skipped: true;
			reason: string;
			sendMessagesResponse: unknown;
		};

		if (bitrixChatId != null) {
			const bitrixCurrentUser = await this.bitrixService.getCurrentUser();
			let operatorAnswerOk = false;
			try {
				operatorAnswerOk = await this.bitrixService.operatorAnswer(bitrixChatId);
				this.logger.log(
					`imopenlines.operator.answer: CHAT_ID=${bitrixChatId} => ${operatorAnswerOk} (взятие диалога оператором)`,
				);
			} catch (errAnswer) {
				this.logger.warn(
					`imopenlines.operator.answer failed for CHAT_ID=${bitrixChatId}: ${errAnswer instanceof Error ? errAnswer.message : errAnswer}`,
				);
			}
			try {
				const { success, leadId, dealId, rawCrmLeadCreateResult, rawDialogGetResult } =
					await this.bitrixService.createLeadFromOpenLineChat(bitrixChatId);
				if (leadId != null || dealId != null) {
					refundRequest.bitrix = {
						...(refundRequest.bitrix ?? {}),
						...(leadId != null && { leadId }),
						...(dealId != null && { dealId: String(dealId) }),
					};
					await this.em.flush();
				}
				// Сразу обновляем сделку: название (TITLE), сумма (OPPORTUNITY) — не ждём REFUND_DEAL_STAGE_CHANGED
				if (refundRequest.bitrix?.dealId) {
					const dealTitle = this.getDealTitleForRefund(refundRequest);
					const opportunity = await this.getRefundTotalAmount(refundRequest.id);
					const fields: Record<string, unknown> = { TITLE: dealTitle };
					if (typeof opportunity === 'number' && opportunity > 0) {
						fields.OPPORTUNITY = opportunity;
					}
					try {
						await this.bitrixService.updateDeal(refundRequest.bitrix.dealId, {
							fields,
						});
						this.logger.log(
							`Updated deal ${refundRequest.bitrix.dealId} TITLE="${dealTitle}"${typeof opportunity === 'number' && opportunity > 0 ? ` OPPORTUNITY=${opportunity}` : ''} for refund ${refundRequest.id}`,
						);
					} catch (err) {
						this.logger.warn(
							`Failed to update deal ${refundRequest.bitrix.dealId}: ${err instanceof Error ? err.message : err}`,
						);
					}

				}
				imopenlinesLeadCreate = {
					sent: { CHAT_ID: bitrixChatId, CONNECTOR: connectorId, LINE: lineId },
					success,
					leadId,
					dealId,
					operatorAnswerBefore: operatorAnswerOk,
					bitrixCurrentUser: bitrixCurrentUser ?? undefined,
					rawCrmLeadCreateResult,
					rawDialogGetResult,
				};
				this.logger.log(
					`imopenlines.crm.lead.create: CHAT_ID=${bitrixChatId} LINE=${lineId} => success=${success} leadId=${leadId ?? '—'} dealId=${dealId ?? '—'} (operatorAnswer=${operatorAnswerOk}, Bitrix user ID=${bitrixCurrentUser?.ID})`,
				);
			} catch (err) {
				const errorMessage = err instanceof Error ? err.message : String(err);
				imopenlinesLeadCreate = {
					sent: { CHAT_ID: bitrixChatId, CONNECTOR: connectorId, LINE: lineId },
					success: false,
					error: errorMessage,
					operatorAnswerBefore: operatorAnswerOk,
					bitrixCurrentUser: bitrixCurrentUser ?? undefined,
				};
				this.logger.warn(
					`imopenlines.crm.lead.create failed for CHAT_ID=${bitrixChatId} LINE=${lineId}: ${errorMessage} (operatorAnswer=${operatorAnswerOk}, Bitrix user ID=${bitrixCurrentUser?.ID})`,
				);
			}
		} else {
			imopenlinesLeadCreate = {
				skipped: true,
				reason: 'Could not extract Bitrix CHAT_ID from imconnector.send.messages response',
				sendMessagesResponse: sendResult,
			};
			this.logger.warn(
				`Could not extract Bitrix CHAT_ID from imconnector.send.messages response, skip imopenlines.crm.lead.create. Response structure: ${JSON.stringify(sendResult)}`,
			);
		}

		this.logger.log(
			`Created chat ${chatId} for refund request ${refundRequestId} (deal will be linked on ONCRMDEALUPDATE with #rr${refundRequestId} in title)`,
		);

		return { chatId, imopenlinesLeadCreate };
	}

	async sendMessageToBitrix(messageId: number, refundRequestId: RefundRequestId): Promise<void> {
		const message = await this.em.findOneOrFail(
			RefundRequestChatMessageEntity,
			{ id: messageId } as any,
			{ populate: ['refundRequest'] },
		);
		const messageRefundId = message.refundRequest.id;
		if (messageRefundId !== refundRequestId) {
			this.logger.warn(
				`Message ${messageId} belongs to refund ${messageRefundId}, not ${refundRequestId}. Skipping send to Bitrix to avoid wrong chat.`,
			);
			return;
		}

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

		// Тот же формат user и chat, что и при создании чата — иначе Bitrix может открыть новый чат (особенно при отправке с files)
		const userName = refundRequest.customer?.email ?? refundRequest.contactFullName ?? '';
		const chatId = refundRequest.bitrix.chatId;
		const chatName = `Возврат #${refundRequest.documentNumber || refundRequest.id}`;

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
						id: `customer_${refundRequest.customer.id}`,
						name: userName,
					},
					message: {
						id: String(messageId),
						date: Math.floor(message.dateCreate.getTime() / 1000),
						text: message.text,
						...(files.length > 0 ? { files } : {}),
					},
					chat: { id: chatId, name: chatName },
				},
			],
		});

		this.logger.log(
			`Sent message ${messageId} to Bitrix chat ${chatId}${files.length > 0 ? ` (with ${files.length} file(s))` : ''}`,
		);
	}

	/**
	 * Обрабатывает входящие сообщения из Bitrix Open Lines.
	 * Возвращает список файлов для скачивания (добавить в очередь DOWNLOAD_ATTACHMENT_FROM_BITRIX).
	 */
	async processIncomingMessage(payload: {
		connector: string;
		line: string;
		messages: Array<{
			im: { chat_id: number; message_id: number };
			message: { text?: string; files?: Array<{ url?: string; name?: string }> };
			chat: { id: string };
		}>;
	}): Promise<Array<{ fileUrl: string; fileName: string; refundRequestId: RefundRequestId; messageId: number }>> {
		const connectorId = this.bitrix24Config.refundConnectorId;
		const lineId = this.bitrix24Config.refundOpenLineId;
		const downloadJobs: Array<{
			fileUrl: string;
			fileName: string;
			refundRequestId: RefundRequestId;
			messageId: number;
		}> = [];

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

			const files = msg.message.files;
			if (Array.isArray(files) && files.length > 0) {
				for (const f of files) {
					// Bitrix: downloadLink — прямая ссылка на скачивание, link — короткая
					const raw = f as { downloadLink?: string; link?: string; url?: string };
					const fileUrl = (raw.downloadLink ?? raw.link ?? raw.url ?? '').trim();
					const fileName = typeof f?.name === 'string' ? f.name.trim() || 'file' : 'file';
					if (fileUrl) {
						downloadJobs.push({
							fileUrl,
							fileName,
							refundRequestId: refundRequest.id,
							messageId: savedMessage.id,
						});
					}
				}
			}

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

		return downloadJobs;
	}

	/** Шаблон в названии сделки: #rr<refundRequestId> — по нему связываем сделку с заявкой на возврат */
	private static readonly DEAL_TITLE_REFUND_PATTERN = /#rr(\d+)/i;

	/** Сумма возврата по позициям заявки (priceFromDocument * qty). */
	/** Название сделки в Bitrix: компания, подразделение, ответственный (shortname). */
	private getDealTitleForRefund(refundRequest: RefundRequestEntity): string {
		const companyName = refundRequest.customer?.company?.name ?? '';
		const departmentTitle = refundRequest.customer?.department?.title ?? '';
		const responsible = refundRequest.customer?.client?.responsible;
		const responsibleShort = responsible
			? [responsible.lastName, responsible.name?.trim()?.[0] ? `${responsible.name.trim()[0]}.` : null]
				.filter(Boolean)
				.join(' ')
			: '';
		const parts = [companyName, departmentTitle, responsibleShort].filter(Boolean);
		return parts.join(', ');
	}

	private async getRefundTotalAmount(refundRequestId: RefundRequestId): Promise<number> {
		const products = await this.em.find(
			RefundRequestProductsEntity,
			{ refundRequest: { id: refundRequestId } } as any,
			{ fields: ['priceFromDocument', 'qty'] },
		);
		return products.reduce((sum, p) => sum + p.priceFromDocument * p.qty, 0);
	}

	async processDealStageChange(
		webhookPayload: Record<string, unknown>,
	): Promise<{ refundRequestId: RefundRequestId; statusId: number } | null> {
		const dealId = String(
			(webhookPayload as any)?.data?.FIELDS?.ID || (webhookPayload as any)?.ID || '',
		);
		if (!dealId) {
			this.logger.warn('Deal stage change webhook missing deal ID');
			return null;
		}

		const deal = await this.bitrixService.getDealById(dealId);
		if (!deal) {
			this.logger.warn(`Deal ${dealId} not found in Bitrix`);
			return null;
		}

		if (Number(deal.CATEGORY_ID) !== BitrixDealCategory.REFUND_REQUESTS) {
			return null;
		}

		const title = (deal.TITLE || '').toString();
		const match = title.match(RefundRequestBitrixService.DEAL_TITLE_REFUND_PATTERN);
		const refundRequestIdFromTitle: RefundRequestId | null = match
			? Number.parseInt(match[1], 10)
			: null;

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
			return null;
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
			return null;
		}

		if (refundRequest.status?.id === newStatusId) {
			return null;
		}

		refundRequest.status = this.em.getReference(RefundRequestStatusEntity, newStatusId);
		await this.em.flush();

		this.logger.log(
			`Updated refund ${refundRequest.id} status to ${newStatusId} from deal ${dealId} stage ${stageId}`,
		);
		return { refundRequestId: refundRequest.id, statusId: newStatusId };
	}

	async downloadAndSaveAttachment(
		fileUrl: string,
		fileName: string,
		refundRequestId: RefundRequestId,
		messageId: number,
	): Promise<number> {
		const response = await fetch(fileUrl);
		if (!response.ok) {
			throw new Error(`Failed to download file from Bitrix: ${response.status}`);
		}

		const buffer = new Uint8Array(await response.arrayBuffer());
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
		const toNum = (v: unknown): number | null => {
			if (typeof v === 'number' && !Number.isNaN(v)) return v;
			if (typeof v === 'string') {
				const parsed = parseInt(v, 10);
				return Number.isNaN(parsed) ? null : parsed;
			}
			return null;
		};
		// DATA.RESULT[0].session.CHAT_ID — реальная структура ответа imconnector.send.messages
		if (typeof result === 'object' && result !== null && !Array.isArray(result)) {
			const r = result as Record<string, unknown>;
			const data = r.DATA as Record<string, unknown> | undefined;
			const resultList = data?.RESULT as unknown[] | undefined;
			const first = resultList?.[0];
			if (first && typeof first === 'object') {
				const session = (first as Record<string, unknown>).session as Record<string, unknown> | undefined;
				const chatId = session?.CHAT_ID ?? session?.chat_id;
				const num = toNum(chatId);
				if (num != null) return num;
			}
		}
		// массив: первый элемент с chat_id / CHAT_ID
		if (Array.isArray(result) && result.length > 0) {
			const first = result[0];
			if (first && typeof first === 'object') {
				const id =
					(first as any).chat_id ?? (first as any).CHAT_ID ?? (first as any).im?.chat_id ?? (first as any).session?.CHAT_ID;
				const num = toNum(id);
				if (num != null) return num;
			}
		}
		// объект: chat_id / CHAT_ID в корне или в первом ключе
		if (typeof result === 'object' && !Array.isArray(result)) {
			const r = result as Record<string, unknown>;
			const rootId = (r as any).chat_id ?? (r as any).CHAT_ID;
			const num = toNum(rootId);
			if (num != null) return num;
			const keys = Object.keys(r).filter((k) => /^\d+$/.test(k));
			if (keys.length > 0) {
				const first = r[keys[0]];
				if (first && typeof first === 'object') {
					const id = (first as any).chat_id ?? (first as any).CHAT_ID;
					return toNum(id);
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
