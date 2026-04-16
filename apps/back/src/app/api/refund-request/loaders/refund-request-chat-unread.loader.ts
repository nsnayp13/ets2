import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { RefundRequestChatMessageService } from '@ets/service';

/**
 * Батч: для каждой заявки — есть ли непрочитанные сообщения от клиента (для менеджера).
 */
@Injectable({ scope: Scope.REQUEST })
export class RefundRequestChatUnreadDataLoader {
	private readonly loader: DataLoader<number, boolean>;

	constructor(private readonly chatMessageService: RefundRequestChatMessageService) {
		this.loader = new DataLoader<number, boolean>(async refundRequestIds => {
			const set = await this.chatMessageService.getRefundIdsWithUnreadCustomerMessages(
				refundRequestIds as number[],
			);
			return refundRequestIds.map(id => set.has(Number(id)));
		});
	}

	unreadCustomerFlagByRefundRequest() {
		return this.loader;
	}
}
