import { AccountEntity, UserEntity } from '@ets/service';
import { OfferRequestMessageOutput } from '../model/offer-request-message.output';
import { OfferRequestItemChangedOutput } from '../model/offer-request-item-changed.output';
import { OfferRequestEventOutput } from '../model/offer-request-event.output';

/**
 * Payload для подписок GraphQL на события проценки
 */
export interface SubscriptionPayload {
	offerRequestMessageAdded?: OfferRequestMessageOutput & { accountId?: number };
	offerRequestItemChanged?: OfferRequestItemChangedOutput & { accountId?: number };
	offerRequestEvent?: OfferRequestEventOutput & { accountId?: number };
}

/**
 * Переменные для подписок GraphQL на события проценки
 */
export interface SubscriptionVariables {
	offerRequestId?: number;
}

/**
 * Контекст для подписок GraphQL на события проценки
 */
export interface SubscriptionContext {
	req?: {
		account?: AccountEntity;
		user?: UserEntity;
		headers?: Record<string, string>;
	};
}
