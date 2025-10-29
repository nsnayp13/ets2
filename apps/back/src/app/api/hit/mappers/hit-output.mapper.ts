import { Injectable } from '@nestjs/common';
import { HitEntity } from '@ets/service';
import { HitOutput } from '../model/hit.output';

/**
 * Hit Output Mapper
 *
 * @description Синхронный маппер для преобразования HitEntity в HitOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class HitOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - HitEntity с полными данными из lib/service
	 * @returns HitOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: HitEntity): HitOutput {
		const output = new HitOutput();

		output.id = entity.id;
		output.text = entity.text || undefined;
		output.dateCreate = entity.dateCreate;
		output.type = entity.type || undefined;
		output.inStock = entity.inStock || undefined;
		output.qtyBestOffer = entity.qtyBestOffer || undefined;
		output.priceBestOffer = entity.priceBestOffer || undefined;
		// FK поля - используем MikroORM Reference для получения ID без populate
		output.productId = entity.product?.id || undefined;
		output.accountId = entity.account.id; // account обязательное поле
		output.userId = entity.user?.id || undefined;
		// Заполняется только через populate из HitResolver (намерено - получить это поле больше никак нельзя)
		output.catalogLevelId = entity?.hitCatalog?.catalogLevel?.id || undefined;

		return output;
	}
}
