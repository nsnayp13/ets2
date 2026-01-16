import {
	ChangeDetectionStrategy,
	Component,
	effect,
	EventEmitter,
	input,
	Output,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';
import { TreeNodeData, TreeNodeType } from '../client-panel/client-panel.component';

export interface ClientTreeNode extends TreeNode {
	data: TreeNodeData;
	children: TreeNode<TreeNodeData>[];
}

// Оставляем для обратной совместимости, но теперь это просто алиас
export type TreeCompanyPanel = ClientTreeNode;

export interface TreeNodeClickEvent {
	id?: number;
	levelType: TreeNodeType;
	isCreate?: boolean; // Флаг для создания новой сущности
	/**
	 * ID клиента, к которому относится действие (используется, например, при создании адреса)
	 */
	clientId?: number;
}

@Component({
	selector: 'ets-tree-company',
	standalone: true,
	imports: [CommonModule, Tree, PrimeTemplate],
	templateUrl: './tree-company.component.html',
	styleUrl: './tree-company.component.css',
	host: { class: 'text-xs' },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeAdminComponent {
	treeData = input<ClientTreeNode[]>([]); // Массив клиентов (первый уровень)

	@ViewChild(Tree) treeComponent!: Tree;

	selectedNode: TreeNode | null = null;
	selectedClient: unknown = null;

	// Сохраняем состояние раскрытых узлов по их ключам
	private expandedKeys: Set<string> = new Set();

	// Добавьте EventEmitter если нужно
	@Output() nodeClick = new EventEmitter<TreeNodeClickEvent>();

	// Флаг для отслеживания первой загрузки
	private isFirstLoad = true;

	// Внутренний сигнал для хранения данных дерева с обновленным состоянием expanded
	internalTreeData = signal<ClientTreeNode[]>([]);

	// Эффект для обновления внутренних данных при изменении входных данных
	private readonly updateTreeDataEffect = effect(() => {
		const data = this.treeData();
		if (data.length > 0) {
			if (this.isFirstLoad) {
				// При первой загрузке раскрываем все узлы используя иммутабельный подход
				const expandedData = data.map(node => this.expandRecursive(node, true));
				this.internalTreeData.set(expandedData);
				// Сохраняем все ключи в expandedKeys
				this.collectAllKeys(expandedData);
				this.isFirstLoad = false;
			} else {
				// При последующих загрузках восстанавливаем сохраненное состояние
				const restoredData = data.map(node => this.restoreExpandedRecursive(node));
				this.internalTreeData.set(restoredData);
			}
		} else {
			this.internalTreeData.set([]);
		}
	});

	// Инициализируйте onDefaultClick правильно
	onDefaultClick() {
		// console.log('Default click:', node.label);
	}

	onNodeClick(node: TreeNode, event: MouseEvent) {
		event.stopPropagation();
		event.preventDefault();

		// Сохраняем выбранный узел
		this.selectedNode = node;

		// console.log('Клик по узлу:', {
		// 	label: node.label,
		// 	type: node.type,
		// 	data: node.data,
		// 	level: this.getNodeLevel(node),
		// });

		switch (node.type) {
			case 'company':
				this.onCompanyClick(node);
				break;
			case 'client':
				this.onClientClick(node);
				break;
			case 'level':
				this.onLevelClick(node);
				break;
			default:
				this.onDefaultClick();
		}

		// Эмитим событие с данными узла только если это новый узел
		const nodeData = node.data as TreeNodeData;
		if (nodeData && nodeData.id != null && nodeData.levelType) {
			// Проверяем, не эмитили ли мы уже событие для этого узла
			if (
				this._lastEmittedId !== nodeData.id ||
				this._lastEmittedLevelType !== nodeData.levelType
			) {
				this._lastEmittedId = nodeData.id;
				this._lastEmittedLevelType = nodeData.levelType;
				this.nodeClick.emit({
					id: nodeData.id,
					levelType: nodeData.levelType,
				});
			}
		}
	}

	// onDefaultClick(node: TreeNode<any>) {
	//   throw new Error('Method not implemented.');
	// }

	private getNodeLevel(node: TreeNode): number {
		let level = 0;
		let parent = node.parent;
		while (parent) {
			level++;
			parent = parent.parent;
		}
		return level;
	}

	// Обработчики для разных типов
	onCompanyClick(node: TreeNode) {
		// console.log('Клик по компании:', node.data?.name);
		// Переключить раскрытие
		node.expanded = !node.expanded;
		// Сохраняем состояние
		this.saveExpandedState(node);
	}

	/**
	 * Собирает состояние всех раскрытых узлов из дерева
	 */
	private collectExpandedState(nodes: TreeNode[]): void {
		for (const node of nodes) {
			if (node.key && node.expanded) {
				this.expandedKeys.add(node.key);
			} else if (node.key && !node.expanded) {
				this.expandedKeys.delete(node.key);
			}
			// Рекурсивно собираем состояние дочерних узлов
			if (node.children) {
				this.collectExpandedState(node.children);
			}
		}
	}

	/**
	 * Сохраняет состояние раскрытых узлов для одного узла
	 */
	private saveExpandedState(node: TreeNode): void {
		if (node.key) {
			if (node.expanded) {
				this.expandedKeys.add(node.key);
			} else {
				this.expandedKeys.delete(node.key);
			}
		}
		// Рекурсивно сохраняем состояние дочерних узлов
		if (node.children) {
			for (const child of node.children) {
				if (child.expanded && child.key) {
					this.expandedKeys.add(child.key);
				}
			}
		}
	}

	/**
	 * Рекурсивно раскрывает или сворачивает узел и все его дочерние узлы (иммутабельный подход)
	 */
	private expandRecursive<T extends TreeNode>(node: T, isExpand: boolean): T {
		return {
			...node,
			expanded: isExpand,
			children: node.children
				? node.children.map(child => this.expandRecursive(child, isExpand))
				: node.children,
		} as T;
	}

	/**
	 * Рекурсивно восстанавливает состояние expanded на основе expandedKeys (иммутабельный подход)
	 */
	private restoreExpandedRecursive<T extends TreeNode>(node: T): T {
		const shouldExpand = node.key ? this.expandedKeys.has(node.key) : false;
		return {
			...node,
			expanded: shouldExpand,
			children: node.children
				? node.children.map(child => this.restoreExpandedRecursive(child))
				: node.children,
		} as T;
	}

	/**
	 * Собирает все ключи узлов, которые должны быть раскрыты
	 */
	private collectAllKeys(nodes: TreeNode[]): void {
		for (const node of nodes) {
			if (node.key && node.expanded) {
				this.expandedKeys.add(node.key);
			}
			if (node.children) {
				this.collectAllKeys(node.children);
			}
		}
	}

	/**
	 * Раскрывает все узлы дерева рекурсивно
	 */
	private expandAllNodes(nodes: TreeNode[]): void {
		for (const node of nodes) {
			// Раскрываем узел, если у него есть дочерние элементы
			if (node.children && node.children.length > 0) {
				// Принудительно устанавливаем expanded = true
				node.expanded = true;
				// Сохраняем состояние в expandedKeys
				if (node.key) {
					this.expandedKeys.add(node.key);
				}
				// Рекурсивно обрабатываем дочерние узлы
				this.expandAllNodes(node.children);
			}
		}
	}

	onClientClick(node: TreeNode) {
		// console.log('Клик по клиенту:', node.data?.name);
		this.selectedClient = node.data;
		this.selectedNode = node;
		// Сохраняем состояние раскрытых узлов
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}
	}

	onLevelClick(node: TreeNode) {
		// Переключаем раскрытие для level-узлов (Адреса, Контакты и т.д.)
		node.expanded = !node.expanded;
		// Сохраняем состояние
		this.saveExpandedState(node);
		// Также сохраняем общее состояние дерева
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}
	}

	// onAddressClick(node: TreeNode) {
	// 	// console.log('Клик по адресу:', node.data?.address);
	// 	// Показать на карте
	// }

	// onContactClick(node: TreeNode) {
	// 	// console.log('Клик по контакту:', node.data?.name);
	// 	// Позвонить или написать
	// }

	// Флаг для предотвращения двойного эмита события
	private _lastEmittedId: number | undefined;
	private _lastEmittedLevelType: TreeNodeType | undefined;

	// Обработчик клика
	handleClick(type: string, node: TreeNode, event: MouseEvent) {
		event.stopPropagation();
		event.preventDefault();

		// Общий обработчик - сохраняем выбранный узел
		this.selectedNode = node;

		// Сохраняем состояние раскрытых узлов перед любыми изменениями
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}

		// Эмитим событие с данными узла только если это новый узел
		const nodeData = node.data as TreeNodeData;
		if (nodeData && typeof nodeData.id === 'number' && nodeData.levelType) {
			// Проверяем, не эмитили ли мы уже событие для этого узла
			if (
				this._lastEmittedId !== nodeData.id ||
				this._lastEmittedLevelType !== nodeData.levelType
			) {
				this._lastEmittedId = nodeData.id;
				this._lastEmittedLevelType = nodeData.levelType;
				this.nodeClick.emit({
					id: nodeData.id,
					levelType: nodeData.levelType,
				});
			}
		}
	}

	/**
	 * Проверяет, является ли узел выбранным
	 */
	isNodeSelected(node: TreeNode): boolean {
		if (!this.selectedNode || !node) {
			return false;
		}
		// Сравниваем по ключу или по данным
		if (node.key && this.selectedNode.key) {
			return node.key === this.selectedNode.key;
		}
		// Если нет ключей, сравниваем по данным
		const nodeData = node.data as TreeNodeData;
		const selectedData = this.selectedNode.data as TreeNodeData;
		if (nodeData && selectedData) {
			return nodeData.id === selectedData.id && nodeData.levelType === selectedData.levelType;
		}
		return false;
	}

	// Метод, который эмитит событие (вызывается PrimeNG Tree при выборе узла)
	onNodeSelect(event: { node: TreeNode }) {
		// Сохраняем выбранный узел
		this.selectedNode = event.node;

		// Сохраняем состояние раскрытых узлов
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}

		const nodeData = event.node.data as TreeNodeData;
		if (nodeData && typeof nodeData.id === 'number' && nodeData.levelType) {
			// Проверяем, не эмитили ли мы уже событие для этого узла
			// (handleClick мог уже эмитить событие)
			if (
				this._lastEmittedId !== nodeData.id ||
				this._lastEmittedLevelType !== nodeData.levelType
			) {
				this._lastEmittedId = nodeData.id;
				this._lastEmittedLevelType = nodeData.levelType;
				this.nodeClick.emit({
					id: nodeData.id,
					levelType: nodeData.levelType,
				});
			}
		}
	}

	// Обработчик клика на иконку добавления
	handleAddClick(node: TreeNode, event: MouseEvent) {
		event.stopPropagation();
		event.preventDefault();

		// Определяем тип сущности для создания на основе label узла
		const label = node.label?.toLowerCase() || '';
		let levelType: TreeNodeType = 'contractor';

		if (label.includes('контрагент')) {
			levelType = 'contractor';
		} else if (label.includes('контакт')) {
			levelType = 'contact';
		} else if (label.includes('адрес')) {
			levelType = 'address';
		} else if (label.includes('регистрац')) {
			levelType = 'account';
		}

		let clientId: number | undefined;
		if (levelType === 'address') {
			// Для создания адреса берем id клиента из родительского узла уровня "Адреса"
			// Структура: client -> level("Адреса") -> [address...]
			const clientNode = node.parent;
			const clientData = clientNode?.data as TreeNodeData | undefined;
			if (clientData && typeof clientData.id === 'number') {
				clientId = clientData.id;
			}
		}

		// Сбрасываем флаги для событий создания (так как id = 0)
		this._lastEmittedId = undefined;
		this._lastEmittedLevelType = undefined;

		// Эмитим событие создания без id, но с clientId (для адресов)
		this.nodeClick.emit({
			levelType,
			isCreate: true,
			clientId,
		});
	}
}
