import { Injectable } from '@nestjs/common';
import { HitOfferEntity } from '@ets/service';
import { HitOfferOutput } from '../model/hit-offer.output';

/**
 * HitOffer Output Mapper
 *
 * @description Синхронный маппер для преобразования HitOfferEntity в HitOfferOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class HitOfferOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - HitOfferEntity с полными данными из lib/service
	 * @returns HitOfferOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: HitOfferEntity): HitOfferOutput {
		const output = new HitOfferOutput();

		output.id = entity.id;
		output.price = entity.price;
		output.srok = entity.srok || undefined;
		output.rest = entity.rest || undefined;

		// FK поля - используем MikroORM Reference для получения ID без запроса к БД
		output.hitId = entity.hit.id;
		output.offerId = entity.offer.id;

		return output;
	}
}
