import { Injectable } from '@nestjs/common';
import { OrderEntity } from '@ets/service';
import { OrderOutput } from '../model/order.output';

/**
 * Order Output Mapper
 *
 * @description Синхронный маппер для преобразования OrderEntity в OrderOutput.
 * НЕ выполняет запросов к БД.
 * FK связи преобразуются в ID для последующего разрешения через @ResolveField.
 */
@Injectable()
export class OrderOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - OrderEntity с полными данными из lib/service
	 * @returns OrderOutput - GraphQL Output модель только с простыми данными
	 */
	entityToOutput(entity: OrderEntity): OrderOutput {
		const output = new OrderOutput();

		output.id = entity.id;
		output.dateCreate = entity.dateCreate || undefined;
		output.comment = entity.comment || undefined;
		output.uuid = entity.uuid ?? undefined;
		// MikroORM Reference: entity.account.id без populate
		output.accountId = entity.account?.id ?? null;

		return output;
	}
}
