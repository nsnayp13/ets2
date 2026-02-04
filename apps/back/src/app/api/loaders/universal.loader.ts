import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { EntityManager } from '@mikro-orm/postgresql';
import { EntityName } from '@mikro-orm/core';

/**
 * Универсальный DataLoader для ManyToOne / OneToOne связей с FK на parent
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Поддерживает любые Entity с FK связями, автоматически выполняет батчевые запросы.
 *
 * Принципы работы:
 * - Принимает Entity класс и поле FK для батчинга
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Поддерживает nullable связи (возвращает null при отсутствии FK)
 * - Автоматически кэширует результаты по ID
 */
@Injectable({ scope: Scope.REQUEST })
export class FKDataLoader {
	private loaders = new Map<string, DataLoader<any, any>>();

	constructor(private em: EntityManager) {}

	/**
	 * Создает или возвращает существующий DataLoader для указанной Entity и FK поля
	 *
	 * @param entityClass - Класс Entity для загрузки
	 * @param fkField - Поле FK для батчинга (например, 'accountId', 'departmentId')
	 * @param options - Дополнительные опции для DataLoader
	 * @returns DataLoader для батчинга запросов
	 *
	 * @example
	 * ```typescript
	 * // В конструкторе резолвера
	 * constructor(private fkDataLoader: FKDataLoader) {}

	 * // Для загрузки DepartmentEntity по id (по умолчанию)
	 * @ResolveField(() => DepartmentOutput, { nullable: true })
	 * async department(@Parent() user: UserOutput): Promise<DepartmentOutput | null> {
	 *   const departmentLoader = this.fkDataLoader.create(DepartmentEntity);
	 *   const department = await departmentLoader.load(user.departmentId);
	 *   return department ? this.departmentMapper.toOutput(department) : null;
	 * }
	 * ```
	 */
	create<TEntity, TKey = number>(
		entityClass: EntityName<TEntity>,
		fkField = 'id',
	): DataLoader<TKey, TEntity | null> {
		const loaderKey = `${typeof entityClass === 'string' ? entityClass : entityClass.name}_${fkField}`;

		if (this.loaders.has(loaderKey)) {
			return this.loaders.get(loaderKey);
		}

		const loader = new DataLoader<TKey, TEntity | null>(async (keys: readonly TKey[]) => {
			// Фильтруем null/undefined значения
			const validKeys = keys.filter(key => key != null) as TKey[];

			if (validKeys.length === 0) {
				return keys.map(() => null);
			}

			// Создаем условие для поиска по FK полю
			const whereCondition = {
				[fkField]: { $in: [...validKeys] },
			};

			// Выполняем батчевый запрос
			const entities = await this.em.find(entityClass as any, whereCondition);

			// Создаем Map для быстрого поиска по FK значению
			const entityMap = new Map<TKey, TEntity>();
			entities.forEach(entity => {
				const fkValue = (entity as any)[fkField];
				if (fkValue != null) {
					entityMap.set(fkValue, entity as TEntity);
				}
			});

			// Возвращаем результаты в том же порядке, что и запросы
			return keys.map(key => {
				if (key == null) return null;
				return entityMap.get(key) || null;
			});
		});

		this.loaders.set(loaderKey, loader);
		return loader;
	}
}
