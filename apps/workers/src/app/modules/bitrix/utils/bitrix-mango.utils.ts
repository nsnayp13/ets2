import { Injectable } from '@nestjs/common';
import { CallEntity } from '@ets/service';

/**
 * Утилиты для работы с данными Mango из CallEntity
 */
@Injectable()
export class BitrixMangoUtils {
	/**
	 * Определяет источник звонка (UF_CRM_1765188062323) на основе данных Mango из CallEntity.
	 * Используется только при обновлении сделки из Mango (при создании источник не ставим).
	 *
	 * @param callEntity - сущность звонка
	 * @returns значение источника: 470 = Авито, 472 = Директ, иначе 544
	 */
	getCallSourceFromMango(callEntity: CallEntity): number {
		const mangoData = (callEntity.mango as Record<string, unknown>) || {};

		if (Object.keys(mangoData).length > 0) {
			const mangoNumber = mangoData.number ? String(mangoData.number) : undefined;
			if (mangoNumber === '74952152355') {
				// 7 (495) 215-23-55 - Я.Директ
				return 472;
			}
			if (mangoNumber === '74996382499') {
				// 7 (499) 638-24-99 - Авито
				return 470;
			}
		}
		return 544;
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
