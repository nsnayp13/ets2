import { Field, Int, ObjectType } from '@nestjs/graphql';
import { OfferRequestMessageOutput } from './offer-request-message.output';
import { OfferRequestItemChangedOutput } from './offer-request-item-changed.output';
import { OfferRequestStatusOutput } from './offer-request-status.output';

/**
 * Объединенное событие для подписки на изменения проценки
 * Может быть сообщением, изменением товара или статусом обработки
 */
@ObjectType()
export class OfferRequestEventOutput {
	@Field(() => String)
	type: 'message' | 'item' | 'status';

	@Field(() => Int)
	offerRequestId: number;

	@Field(() => OfferRequestMessageOutput, { nullable: true })
	message?: OfferRequestMessageOutput;

	@Field(() => OfferRequestItemChangedOutput, { nullable: true })
	item?: OfferRequestItemChangedOutput;

	@Field(() => OfferRequestStatusOutput, { nullable: true })
	status?: OfferRequestStatusOutput;
}
