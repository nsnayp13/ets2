import { Injectable, Scope } from '@nestjs/common';
import { GraphQLResolveInfo } from 'graphql';
import { getPreloadableConfigs, PreloadableOptions } from './preloadable.registry';
import DataLoader from 'dataloader';
import { SelectionNode } from 'graphql/language/ast';
import { Type } from '@nestjs/common';

export enum RelationType {
	ManyToOne = 'MANY_TO_ONE',
	OneToMany = 'ONE_TO_MANY',
	ManyToMany = 'MANY_TO_MANY',
}

@Injectable({ scope: Scope.REQUEST })
export class DataPreloaderService {
	private readonly registeredFields = new Map<
		string,
		{ loader: DataLoader<any, any>; fieldName: string; options: PreloadableOptions }
	>();

	init(resolverContext: any) {
		const resolverClass = resolverContext.constructor as Type<any>;
		const configs = getPreloadableConfigs(resolverClass);

		for (const config of configs) {
			const loader = resolverContext[config.propertyKey];
			if (!loader) {
				throw new Error(
					`Preloadable loader ${config.propertyKey} not found in ${resolverClass.name}`,
				);
			}

			const entity = config.entityName || resolverClass.name.replace('Resolver', '');
			const key = `${entity}:${config.fieldName}`;
			this.registeredFields.set(key, {
				loader,
				fieldName: config.fieldName,
				options: config.options || {},
			});
		}
	}

	async preloadForEntities<T extends { id: number }>(
		entityName: string,
		entities: T[],
		info: GraphQLResolveInfo,
	) {
		if (entities.length === 0) return;

		// Собираем все загрузчики для запрошенных полей
		const fieldConfigs = Array.from(this.registeredFields.entries())
			.filter(([key]) => key.startsWith(`${entityName}:`))
			.map(([key, config]) => ({
				...config,
				key,
			}))
			.filter(config => this.isFieldRequested(config.fieldName, info));

		// Обрабатываем каждую конфигурацию поля
		for (const config of fieldConfigs) {
			try {
				const relationType = config.options.relationType || RelationType.ManyToOne;

				switch (relationType) {
					case RelationType.ManyToOne:
						await this.handleManyToOne(entities, config);
						break;

					case RelationType.OneToMany:
					case RelationType.ManyToMany:
						await this.handleOneToMany(entities, config);
						break;
				}
			} catch (error) {
				console.error(`Error preloading field ${config.fieldName}:`, error);
			}
		}
	}

	private async handleManyToOne<T>(
		entities: T[],
		config: {
			loader: DataLoader<any, any>;
			fieldName: string;
			options: PreloadableOptions;
		},
	) {
		const foreignKey = config.options.foreignKey || `${config.fieldName}Id`;

		// Собираем все ID для загрузки
		const idsToLoad = new Set<number>();
		entities.forEach((entity: any) => {
			let id: number | undefined | null = entity[foreignKey];
			if (id === undefined || id === null) {
				const relationObj = entity[config.fieldName];
				if (relationObj && typeof relationObj === 'object' && 'id' in relationObj) {
					id = relationObj.id as number;
				}
			}
			if (id !== undefined && id !== null) {
				idsToLoad.add(id);
			}
		});

		if (idsToLoad.size === 0) return;

		// Загружаем связанные сущности
		const results = await config.loader.loadMany(Array.from(idsToLoad));

		// Создаем карту результатов
		const resultMap = new Map();
		results.forEach((result, index) => {
			if (!(result instanceof Error)) {
				const id = Array.from(idsToLoad)[index];
				resultMap.set(id, result);
			}
		});

		// Распределяем результаты по сущностям
		entities.forEach((entity: any) => {
			let id: number | undefined | null = entity[foreignKey];
			if (id === undefined || id === null) {
				const relationObj = entity[config.fieldName];
				if (relationObj && typeof relationObj === 'object' && 'id' in relationObj) {
					id = relationObj.id as number;
				}
			}
			if (id !== undefined && id !== null && resultMap.has(id)) {
				entity[config.fieldName] = resultMap.get(id);
			}
		});
	}

	private async handleOneToMany<T extends { id: number }>(
		entities: T[],
		config: {
			loader: DataLoader<any, any>;
			fieldName: string;
			options: PreloadableOptions;
		},
	) {
		// Собираем ID родительских сущностей
		const parentIds = entities.map(e => e.id);

		// Загружаем связанные сущности
		const results = await config.loader.loadMany(parentIds);

		// Распределяем результаты
		entities.forEach((entity, index) => {
			const result = results[index];
			if (!(result instanceof Error)) {
				entity[config.fieldName] = result || [];
			} else {
				entity[config.fieldName] = [];
			}
		});
	}

	/**
	 * Улучшенная проверка запрошенных полей с поддержкой вложенных структур
	 */
	private isFieldRequested(fieldName: string, info: GraphQLResolveInfo): boolean {
		const checkSelections = (selections: ReadonlyArray<SelectionNode>): boolean => {
			return selections.some(selection => {
				if (selection.kind === 'Field') {
					// Прямое совпадение имени поля
					if (selection.name.value === fieldName) return true;

					// Рекурсивная проверка вложенных полей
					if (selection.selectionSet) {
						return checkSelections(selection.selectionSet.selections);
					}
				}

				// Обработка фрагментов
				if (selection.kind === 'InlineFragment' && selection.selectionSet) {
					return checkSelections(selection.selectionSet.selections);
				}

				// Обработка распространения фрагментов
				if (selection.kind === 'FragmentSpread') {
					const fragment = info.fragments[selection.name.value];
					if (fragment && fragment.selectionSet) {
						return checkSelections(fragment.selectionSet.selections);
					}
				}

				return false;
			});
		};

		// Проверяем все ноды запроса
		return info.fieldNodes.some(
			node => node.selectionSet && checkSelections(node.selectionSet.selections),
		);
	}
}
