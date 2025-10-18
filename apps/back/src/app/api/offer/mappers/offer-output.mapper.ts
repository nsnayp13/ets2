import { Injectable } from '@nestjs/common';
import { OfferEntity } from '@ets/service';
import { OfferOutput } from '../model/offer.output';

@Injectable()
export class OfferOutputMapper {
	entityToOutput(entity: OfferEntity): OfferOutput {
		const output = new OfferOutput();

		output.id = entity.id.toString();
		output.dateCreate = entity.dateCreate;
		output.productId = entity.product.id;
		output.priceListId = entity.priceList?.id;
		output.price = entity.price;
		output.cost = entity.cost;
		output.rest = entity.rest;
		output.active = entity.isActual;
		output.name = entity.name;
		output.weight = entity.weight;
		output.minPrice = entity.minPrice;
		output.multQtySale = entity.multQtySale;

		return output;
	}
}
