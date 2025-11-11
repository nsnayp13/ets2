import { Injectable } from '@nestjs/common';
import { CatalogLevelEntity } from '@ets/service';
import { CatalogLevelOutput } from '@ets/service';

/**
 * CatalogLevel Output Mapper
 *
 * @description Синхронный маппер для преобразования CatalogLevelEntity в CatalogLevelOutput.
 * НЕ выполняет запросов к БД.
 * Для полей isFoundProduct и hasChild используются значения по умолчанию (требуют дополнительных запросов).
 */
@Injectable()
export class CatalogLevelOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - CatalogLevelEntity с полными данными из lib/service
	 * @returns CatalogLevelOutput - GraphQL Output модель
	 */
	entityToOutput(entity: CatalogLevelEntity): CatalogLevelOutput {
		const output = new CatalogLevelOutput();

		output.id = entity.id;
		output.parentId = entity.parentId;
		output.name = entity.name;
		output.description = entity.description;
		output.url = entity.url;
		output.imagePath = entity.imagePath;
		output.productId = entity.productId;
		output.productNumber = entity.productNumber;
		output.topId = entity.topId;
		output.catalogLevelTypeId = entity.catalogLevelTypeId;

		// Значения по умолчанию для полей, требующих дополнительных запросов
		output.isFoundProduct = false;
		output.hasChild = null;
		output.hitsCount = null;

		return output;
	}
}
