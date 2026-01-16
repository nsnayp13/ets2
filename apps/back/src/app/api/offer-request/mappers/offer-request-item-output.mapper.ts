import { OfferRequestItemEntity } from '@ets/service';
import { OfferRequestItemOutput } from '../model/offer-request-item.output';

/**
 * Mapper: OfferRequestItemEntity → OfferRequestItemOutput
 *
 * @description Синхронный маппер БЕЗ запросов к БД.
 * FK преобразуются в ID поля.
 */
export class OfferRequestItemOutputMapper {
	static map(entity: OfferRequestItemEntity): OfferRequestItemOutput {
		const output = new OfferRequestItemOutput();

		output.id = entity.id;
		output.offerRequestId = entity.offerRequest.id; // MikroORM Reference
		output.productId = entity.product.id; // MikroORM Reference
		// Убеждаемся что hitId это число (BigIntScalar ожидает number)
		output.hitId =
			typeof entity.hit.id === 'string' ? parseInt(entity.hit.id, 10) : Number(entity.hit.id);
		output.quantity = entity.quantity;
		output.order = entity.order;
		output.dateCreate = entity.dateCreate;

		return output;
	}

	static mapMany(entities: OfferRequestItemEntity[]): OfferRequestItemOutput[] {
		return entities.map(entity => this.map(entity));
	}
}
