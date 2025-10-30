import { Injectable } from '@nestjs/common';
import { ItemEntity } from '@ets/service';
import { ItemOutput } from '../model/item.output';

/**
 * Item Output Mapper
 *
 * @description Синхронный маппер для преобразования ItemEntity в ItemOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class ItemOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - ItemEntity с полными данными из lib/service
	 * @returns ItemOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: ItemEntity): ItemOutput {
		const output = new ItemOutput();

		output.id = entity.id;

		//TODO нет ключа, надо бы вообще удалить эту хрень
		output.statusId = null;
		output.dateCreate = entity.dateCreate;
		// FK поля - используем MikroORM Reference для получения ID без populate
		// Добавляем безопасный доступ на случай если Reference не инициализирован
		output.offerId = entity.offer?.id;
		output.accountId = entity.account?.id;
		output.qty = entity.qty;
		output.orderId = entity.order?.id;
		output.price = entity.price;
		output.basketId = entity.basket?.id;
		output.hitId = entity.hit?.id;
		output.avia = entity.avia;

		return output;
	}
}
