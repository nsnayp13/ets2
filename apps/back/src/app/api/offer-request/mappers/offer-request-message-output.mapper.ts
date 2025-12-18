import { OfferRequestMessageEntity } from '@ets/service';
import { OfferRequestMessageOutput } from '../model/offer-request-message.output';

/**
 * Mapper: OfferRequestMessageEntity → OfferRequestMessageOutput
 *
 * @description Синхронный маппер БЕЗ запросов к БД.
 * FK преобразуются в ID поля.
 */
export class OfferRequestMessageOutputMapper {
	static map(entity: OfferRequestMessageEntity): OfferRequestMessageOutput {
		const output = new OfferRequestMessageOutput();

		output.id = entity.id;
		// MikroORM Reference: entity.offerRequest.id работает БЕЗ populate - FK хранится в Reference
		output.offerRequestId = entity.offerRequest.id;
		output.role = entity.role;
		output.content = entity.content;
		output.attachmentType = entity.attachmentType;
		output.attachmentUrl = entity.attachmentUrl;
		output.dateCreate = entity.dateCreate;

		return output;
	}

	static mapMany(entities: OfferRequestMessageEntity[]): OfferRequestMessageOutput[] {
		return entities.map(entity => this.map(entity));
	}
}
