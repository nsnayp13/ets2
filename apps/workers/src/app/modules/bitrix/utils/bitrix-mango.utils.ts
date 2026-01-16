import { Injectable } from '@nestjs/common';
import { CallEntity } from '@ets/service';

/**
 * Утилиты для работы с данными Mango из CallEntity
 */
@Injectable()
export class BitrixMangoUtils {
	/**
	 * Определяет источник звонка (UF_CRM_1765188062323) на основе данных Mango из CallEntity
	 * Смотрит только на callEntity.mango
	 *
	 * @param callEntity - сущность звонка
	 * @returns значение источника:
	 *   470 = "Звонок манго (Авито)" (number: 74996382499)
	 *   472 = "Звонок манго (Директ)" (number: 74952152355)
	 *   474 = "Звонок манго (Qwep)" (number: 74953748141)
	 *   464 = "Звонок манго" (если есть данные mango, но номер не один из трех)
	 *   468 = "Заказ обратного перезвонка" (Asterisk ext 755)
	 *   462 = "Звонок внтуренний (ни с кем не связанный)" (по умолчанию)
	 */
	getCallSourceFromMango(callEntity: CallEntity): number {
		const mangoData = (callEntity.mango as Record<string, unknown>) || {};

		// Если есть данные Mango, определяем источник по номеру
		if (Object.keys(mangoData).length > 0) {
			const mangoNumber = mangoData.number ? String(mangoData.number) : undefined;

			if (mangoNumber === '74952152355') {
				// 7 (495) 215-23-55 - Я.Директ
				return 472;
			} else if (mangoNumber === '74953748141') {
				// 7 (495) 374-81-41 - Реклама.Qwep
				return 474;
			} else if (mangoNumber === '74996382499') {
				// 7 (499) 638-24-99 - Авито
				return 470;
			} else {
				// Есть данные mango, но номер отсутствует или не один из трех
				return 464;
			}
		}

		// Если нет данных Mango, проверяем другие условия
		if (callEntity.providerId === 3 && callEntity.ext === 755) {
			// Asterisk и ext 755 = обратный звонок
			return 468;
		}

		// По умолчанию - внутренний звонок
		return 462;
	}

	/**
	 * Получает UTM метки из callEntity.mango
	 * @param callEntity - сущность звонка
	 * @returns объект с UTM метками или пустой объект
	 */
	getUtmFieldsFromMango(callEntity: CallEntity): Record<string, string> {
		const mangoData = (callEntity.mango as Record<string, string>) || {};
		const utmFields: Record<string, string> = {};

		if (mangoData.utmSource) {
			utmFields.UTM_SOURCE = mangoData.utmSource;
		}
		if (mangoData.utmMedium) {
			utmFields.UTM_MEDIUM = mangoData.utmMedium;
		}
		if (mangoData.utmCampaign) {
			utmFields.UTM_CAMPAIGN = mangoData.utmCampaign;
		}

		return utmFields;
	}

	/**
	 * Получает все поля для обновления сделки из callEntity.mango (источник + UTM метки)
	 * @param callEntity - сущность звонка
	 * @returns объект с полями для обновления сделки
	 */
	getDealUpdateFieldsFromMango(callEntity: CallEntity): Record<string, unknown> {
		const source = this.getCallSourceFromMango(callEntity);
		const utmFields = this.getUtmFieldsFromMango(callEntity);

		return {
			UF_CRM_1765188062323: source, // Источник
			...utmFields, // UTM метки
		};
	}
}
