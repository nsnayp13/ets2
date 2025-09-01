import { registerPreloadable } from '../preloadable.registry';
import type { PreloadableOptions } from '../preloadable.registry';
import { Type } from '@nestjs/common';

/**
 * Декоратор для автоматической регистрации загрузчиков
 * @param fieldName Имя GraphQL-поля, для которого производится предзагрузка
 * @param entityName Опциональное имя сущности (по умолчанию имя класса резолвера)
 */
export function Preloadable(
	fieldName: string,
	entityName?: string,
	options?: PreloadableOptions,
): PropertyDecorator {
	return (target: object, propertyKey: string | symbol) => {
		// Явное приведение типа к Type<any>
		const constructor = target.constructor as Type<any>;

		registerPreloadable({
			target: constructor,
			propertyKey: propertyKey.toString(),
			fieldName,
			entityName,
			options,
		});
	};
}
