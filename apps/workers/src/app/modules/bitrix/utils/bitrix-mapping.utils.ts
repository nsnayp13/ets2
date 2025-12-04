import { Injectable } from '@nestjs/common';
import { MANGO_TO_BITRIX_FIELD_MAPPING, BitrixFieldType } from '@ets/config';

/**
 * Утилиты для маппинга полей Mango в Bitrix24
 */
@Injectable()
export class BitrixMappingUtils {
	/**
	 * Получает значение из source (строка или функция)
	 */
	private getSourceValue(
		source: string | ((data: Record<string, string>) => string | undefined),
		data: Record<string, string>,
	): string | undefined {
		if (typeof source === 'function') {
			return source(data);
		}

		return data[source];
	}

	/**
	 * Применяет маппинг полей Mango в поля Bitrix24
	 * @param data - данные из Mango webhook
	 * @param formatPhoneNumber - функция для форматирования номера телефона
	 * @returns объект с замапленными полями
	 */
	applyMangoToBitrixMapping(
		data: Record<string, string>,
		formatPhoneNumber: (phone: string) => string | null,
	): Record<string, string | number | Array<{ VALUE: string; VALUE_TYPE: string }> | undefined> {
		const mappedFields: Record<
			string,
			string | number | Array<{ VALUE: string; VALUE_TYPE: string }> | undefined
		> = {};

		for (const [bitrixField, mapping] of Object.entries(MANGO_TO_BITRIX_FIELD_MAPPING)) {
			// Получаем значение из source
			const rawValue = this.getSourceValue(mapping.source, data);

			// Если значение не получено, используем defaultValue если он есть
			let value: string | number | undefined = rawValue;
			if (value === undefined || value === '') {
				if (mapping.defaultValue !== undefined) {
					value =
						typeof mapping.defaultValue === 'function'
							? mapping.defaultValue()
							: mapping.defaultValue;
				} else {
					continue; // Пропускаем поле, если нет значения и нет defaultValue
				}
			}

			// Обрабатываем в зависимости от типа поля
			switch (mapping.type) {
				case BitrixFieldType.NUMBER:
					mappedFields[bitrixField] = Number(value);
					break;

				case BitrixFieldType.PHONE_ARRAY:
					// Для PHONE_ARRAY форматируем номер и создаем массив объектов
					if (typeof value === 'string') {
						const formattedPhone = formatPhoneNumber(value);
						if (formattedPhone) {
							mappedFields[bitrixField] = [
								{ VALUE: formattedPhone, VALUE_TYPE: 'WORK' },
							];
						}
					}
					break;

				case BitrixFieldType.STRING:
				default:
					mappedFields[bitrixField] = String(value);
					break;
			}
		}

		return mappedFields;
	}
}
