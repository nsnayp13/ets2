import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { EntityManager } from '@mikro-orm/postgresql';
import { CoreConfig, BULL_QUEUES, WORKERS_PROCESS_NAMES } from '@ets/config';
import {
	AccountEntity,
	RefundRequestEntity,
	RefundRequestId,
	RefundRequestService,
	UserEntity,
} from '@ets/service';

@Injectable()
export class RefundRequestNotificationService {
	private readonly logger = new Logger(RefundRequestNotificationService.name);
	private readonly qualityManagerStatusIds = [6, 7, 8];

	private isNotificationsDisabledForRefunds(): boolean {
		return this.coreConfig.env === 'development';
	}

	constructor(
		private readonly em: EntityManager,
		private readonly coreConfig: CoreConfig,
		private readonly refundRequestService: RefundRequestService,
		@InjectQueue(BULL_QUEUES.NOTIFICATIONS)
		private readonly notificationsQueue: Queue,
	) {}

	async notifyNewRefundRequest(refundRequestId: RefundRequestId): Promise<void> {
		if (this.isNotificationsDisabledForRefunds()) {
			this.logger.debug(
				`Skip refund notification (new request ${String(refundRequestId)}) in development mode`,
			);
			return;
		}
		const refund = await this.loadRefund(refundRequestId);
		if (!refund) {
			return;
		}

		const responsible = await this.getRefundResponsible(refund);
		await this.enqueueEmail(
			responsible?.email ?? null,
			'Etsgroup. Новое обращение на возврат',
			this.wrapManagerEmailBody(refund, 'Новое обращение на возврат.'),
		);
	}

	async notifyChatMessage(refundRequestId: RefundRequestId, senderUserType: 'customer' | 'manager'): Promise<void> {
		if (this.isNotificationsDisabledForRefunds()) {
			this.logger.debug(
				`Skip refund notification (chat ${String(refundRequestId)}) in development mode`,
			);
			return;
		}
		const refund = await this.loadRefund(refundRequestId);
		if (!refund) {
			return;
		}

		if (senderUserType === 'customer') {
			const responsible = await this.getRefundResponsible(refund);
			await this.enqueueEmail(
				responsible?.email ?? null,
				'Etsgroup. Новое сообщение по обращению на возврат',
				this.wrapManagerEmailBody(
					refund,
					'Вам пришло сообщение в личном кабинете по обращению на возврат.',
				),
			);
			return;
		}

		await this.enqueueEmail(
			refund.customer?.email ?? null,
			'Etsgroup. Новое сообщение по обращению на возврат',
			this.wrapCustomerEmailBody(
				'Вам пришло сообщение в личном кабинете по обращению на возврат.',
			),
		);
	}

	async notifyStatusChanged(refundRequestId: RefundRequestId): Promise<void> {
		if (this.isNotificationsDisabledForRefunds()) {
			this.logger.debug(
				`Skip refund notification (status ${String(refundRequestId)}) in development mode`,
			);
			return;
		}
		const refund = await this.loadRefund(refundRequestId);
		if (!refund?.status) {
			return;
		}

		const statusId = Number(refund.status.id);
		const statusName = refund.status.name ?? `#${statusId}`;
		const managerStatusBody = `У обращения на возврат сменился статус на "${this.escapeHtml(statusName)}".`;
		const customerStatusBody = `У обращения на возврат сменился статус на "${this.escapeHtml(statusName)}".`;

		if (statusId === 2 || statusId === 3) {
			const responsible = await this.getRefundResponsible(refund);
			await this.enqueueEmail(
				responsible?.email ?? null,
				'Etsgroup. Смена статуса обращения на возврат',
				this.wrapManagerEmailBody(refund, managerStatusBody),
			);
		} else {
			await this.enqueueEmail(
				refund.customer?.email ?? null,
				'Etsgroup. Смена статуса обращения на возврат',
				this.wrapCustomerEmailBody(customerStatusBody),
			);
		}

		if (
			Number(refund.reason?.id) === 2 &&
			this.qualityManagerStatusIds.includes(statusId)
		) {
			const customerResponsible = await this.getCustomerResponsible(refund.customer?.id ?? null);
			if (!customerResponsible?.email) {
				return;
			}

			const qualityContent = this.wrapManagerEmailBody(
				refund,
				`У обращения на возврат сменился статус на "${this.escapeHtml(statusName)}"${
					statusId === 8 ? '.' : '. ОРА согласовал возврат.'
				}`,
			);
			await this.enqueueEmail(
				customerResponsible.email,
				`Etsgroup. Смена статуса обращения на возврат ${refund.id}`,
				qualityContent,
			);
		}
	}

	private async loadRefund(refundRequestId: RefundRequestId): Promise<RefundRequestEntity | null> {
		return this.em.findOne(
			RefundRequestEntity,
			{ id: refundRequestId } as never,
			{ populate: ['customer', 'status', 'reason', 'brand'] },
		);
	}

	private async getRefundResponsible(refund: RefundRequestEntity): Promise<UserEntity | null> {
		return this.refundRequestService.getResponsibleForRefund({
			customerId: refund.customer?.id ?? null,
			reasonId: refund.reason?.id ?? null,
			brandId: refund.brand?.id ?? null,
		});
	}

	private async getCustomerResponsible(customerId: number | null): Promise<UserEntity | null> {
		if (!customerId) {
			return null;
		}

		const account = await this.em.findOne(
			AccountEntity,
			{ id: customerId },
			{ populate: ['clientAccount.client.responsible'] },
		);
		return account?.clientAccount?.client?.responsible ?? null;
	}

	private async enqueueEmail(email: string | null | undefined, title: string, content: string): Promise<void> {
		const normalizedEmail = email?.trim();
		if (!normalizedEmail) {
			return;
		}

		try {
			await this.notificationsQueue.add(
				WORKERS_PROCESS_NAMES.REFUND_REQUEST_EMAIL,
				{
					email: normalizedEmail,
					title,
					content,
				},
				{
					removeOnComplete: { count: 100 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 1000 },
				},
			);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			const stack = error instanceof Error ? error.stack : undefined;
			this.logger.error(`Failed to enqueue refund email to ${normalizedEmail}: ${message}`, stack);
		}
	}

	private wrapManagerEmailBody(refund: RefundRequestEntity, content: string): string {
		return `${content}<br><a href="${this.buildManagerRefundLink(refund)}">Открыть заявку в админке.</a>`;
	}

	private wrapCustomerEmailBody(content: string): string {
		return content;
	}

	private buildManagerRefundLink(refund: RefundRequestEntity): string {
		const baseUrl = this.getLayoutAppOrigin();
		const key = refund.uuid ?? String(refund.id);
		return `${baseUrl}/layout/admin/refund-requests/${encodeURIComponent(key)}`;
	}

	/** Origin SPA из APP_URL (например https://api.etsgroup.ru) — ссылки в письмах ведут в тот же хост, что и фронт. */
	private getLayoutAppOrigin(): string {
		const appUrl = this.coreConfig.appUrl?.trim() || 'https://api.etsgroup.ru';

		try {
			const url = new URL(appUrl);
			url.pathname = '';
			url.search = '';
			url.hash = '';
			return url.toString().replace(/\/$/, '');
		} catch {
			return appUrl.replace(/\/$/, '');
		}
	}

	private escapeHtml(value: string): string {
		return value
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;');
	}
}
