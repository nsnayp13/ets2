import { OfferRequestEntity } from '@ets/service';
import { OfferRequestOutput } from '../model/offer-request.output';

/**
 * Mapper: OfferRequestEntity → OfferRequestOutput
 *
 * @description Синхронный маппер БЕЗ запросов к БД.
 * FK преобразуются в ID поля.
 */
export class OfferRequestOutputMapper {
	static map(entity: OfferRequestEntity): OfferRequestOutput {
		const output = new OfferRequestOutput();

		output.id = entity.id;
		output.title = entity.title;
		output.dateCreate = entity.dateCreate;
		output.dateModified = entity.dateModified;
		output.accountId = entity.account.id; // MikroORM Reference - доступ к .id БЕЗ populate
		output.userId = entity.user.id; // MikroORM Reference - доступ к .id БЕЗ populate
		output.basketId = entity.basket.id; // MikroORM Reference - доступ к .id БЕЗ populate
		output.orderId = entity.order?.id ?? null; // MikroORM Reference - доступ к .id БЕЗ populate
		output.status = entity.status;

		return output;
	}

	static mapMany(entities: OfferRequestEntity[]): OfferRequestOutput[] {
		return entities.map(entity => this.map(entity));
	}
}
