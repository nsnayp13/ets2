import { computed, inject, Injectable } from '@angular/core';
import { TreeStore } from '../signal-store/tree.signal-store';
import { TreeNode } from 'primeng/api';

// TODO: протестировать сервис для подготовки данных
export interface TreeParams {
	limit?: number | null;
	productId?: string | null;
	hitId?: number | null;
}

@Injectable({
	providedIn: 'root',
})
export class TreeService {
	private readonly store = inject(TreeStore);

	levels = computed(() => this.store.levels());
	loading = computed(() => this.store.loading());
	error = computed(() => this.store.error());

	setParams(params: TreeParams) {
		this.store.setParams(params);
	}

	load(params?: TreeParams) {
		this.store.load(params);
	}

	/**
	 * Преобразует плоский список элементов произвольного типа в древовидную структуру.
	 *
	 * Метод является универсальным (generic) и позволяет указать,
	 * какие поля использовать в качестве идентификатора, родителя,
	 * отображаемой метки и признака наличия дочерних элементов.
	 *
	 * Построенное дерево совместимо с UI-компонентами —
	 * например, PrimeNG Tree, Angular Material Tree и т.д.
	 *
	 * @typeParam T - тип исходных элементов.
	 *
	 * @param items - Плоский массив элементов, из которых нужно построить дерево.
	 * @param options - Объект с функциями-мапперами:
	 *   @param options.id        - Функция, возвращающая уникальный идентификатор элемента.
	 *   @param options.parentId  - Функция, возвращающая идентификатор родительского элемента, либо null для корневого узла.
	 *   @param options.label     - (необязательно) Функция, возвращающая текст метки узла.
	 *   @param options.hasChildren - (необязательно) Функция, определяющая наличие дочерних элементов.
	 *
	 * @returns Массив корневых узлов, каждый из которых содержит вложенные дочерние узлы.
	 *
	 * @example
	 * interface Category {
	 *   id: number;
	 *   parentId: number | null;
	 *   name: string;
	 * }
	 *
	 * const categories: Category[] = [
	 *   { id: 1, parentId: null, name: 'Категория' },
	 *   { id: 2, parentId: 1, name: 'Подкатегория' }
	 * ];
	 *
	 * const tree = treeBuilderService.buildTree(categories, {
	 *   id: c => c.id,
	 *   parentId: c => c.parentId,
	 *   label: c => c.name
	 * });
	 *
	 * // Результат:
	 * // [
	 * //   {
	 * //     key: "1",
	 * //     label: "Категория",
	 * //     children: [
	 * //       { key: "2", label: "Подкатегория", children: [] }
	 * //     ]
	 * //   }
	 * // ]
	 */

	buildTree<T>(
		items: T[],
		options: {
			id: (item: T) => number;
			parentId: (item: T) => number | null;
			label?: (item: T) => string;
			hasChildren?: (item: T) => boolean;
		},
	): TreeNode<T>[] {
		if (!Array.isArray(items) || items.length === 0) {
			return [];
		}

		const { id, parentId, label, hasChildren } = options;

		// Карта parentId -> список детей
		const byParent = new Map<number | null, T[]>();

		// Набор всех id, нужен для определения корней
		const idSet = new Set<number>(items.map(item => id(item)));

		// Группировка элементов по parentId
		for (const item of items) {
			const pid = parentId(item);
			const list = byParent.get(pid) ?? [];
			list.push(item);
			byParent.set(pid, list);
		}

		// Рекурсивный построитель TreeNode<T>
		const toNode = (item: T): TreeNode<T> => ({
			key: String(id(item)),
			label: label ? label(item) : String(id(item)),
			data: item,
			leaf: hasChildren ? !hasChildren(item) : !byParent.get(id(item))?.length,
			children: (byParent.get(id(item)) ?? []).map(toNode),
		});

		// Определяем корневые узлы: parentId = null или parentId отсутствует в idSet
		const roots = items.filter(i => {
			const pid = parentId(i);
			return pid === null || !idSet.has(pid);
		});

		return roots.map(toNode);
	}
}
