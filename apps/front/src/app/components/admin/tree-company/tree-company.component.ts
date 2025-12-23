import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	input,
	Output,
	ViewChild,
	effect,
	ChangeDetectorRef,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { TreeNodeData, TreeNodeType } from '../client-panel/client-panel.component';

interface ClientTreeNode extends TreeNode {
	children: TreeNode<TreeNodeData>[];
}

export interface TreeCompanyPanel extends TreeNode {
	data: TreeNodeData;
	children: ClientTreeNode[];
}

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
	imports: [CommonModule, Tree, PrimeTemplate, HeadlineComponent],
	templateUrl: './tree-company.component.html',
	styleUrl: './tree-company.component.css',
	host: { class: 'text-xs' },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeAdminComponent {
	treeData = input<TreeCompanyPanel[]>([]); // Используем CustomTreeNode из сервиса
	// treeData = input<TreeNode[]>([]); // Используем TreeNode без компании

	@ViewChild(Tree) treeComponent!: Tree;

	selectedNode: TreeNode | null = null;
	selectedClient: unknown = null;

	// Сохраняем состояние раскрытых узлов по их ключам
	private expandedKeys: Set<string> = new Set();

	// Добавьте EventEmitter если нужно
	@Output() nodeClick = new EventEmitter<TreeNodeClickEvent>();

	private readonly cdr = inject(ChangeDetectorRef);

	// Эффект для восстановления состояния раскрытых узлов при изменении treeData
	private readonly restoreExpandedEffect = effect(() => {
		const data = this.treeData();
		if (data.length > 0) {
			// Используем setTimeout с небольшой задержкой, чтобы дать время PrimeNG Tree обновить внутреннее состояние
			setTimeout(() => {
				this.restoreExpandedState(data);
				// Дополнительная попытка восстановления после следующего тика
				setTimeout(() => {
					if (this.treeComponent?.value) {
						this.restoreExpandedState(this.treeComponent.value);
					}
				}, 10);
			}, 0);
		}
	});

	// Инициализируйте onDefaultClick правильно
	onDefaultClick() {
		// console.log('Default click:', node.label);
	}

	onNodeClick(node: TreeNode, event: MouseEvent) {
		event.stopPropagation();
		event.preventDefault();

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

		// Эмитим событие с данными узла
		const nodeData = node.data as TreeNodeData;
		if (nodeData && nodeData.id != null && nodeData.levelType) {
			this.nodeClick.emit({
				id: nodeData.id,
				levelType: nodeData.levelType,
			});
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
	 * Восстанавливает состояние раскрытых узлов
	 */
	private restoreExpandedState(nodes: TreeNode[]): void {
		let hasChanges = false;
		for (const node of nodes) {
			if (node.key && this.expandedKeys.has(node.key)) {
				if (!node.expanded) {
					node.expanded = true;
					hasChanges = true;
				}
			} else if (node.key && !this.expandedKeys.has(node.key)) {
				if (node.expanded) {
					node.expanded = false;
					hasChanges = true;
				}
			}
			// Рекурсивно восстанавливаем состояние дочерних узлов
			if (node.children) {
				this.restoreExpandedState(node.children);
			}
		}
		// Принудительно обновляем представление только если были изменения
		if (hasChanges) {
			this.cdr.markForCheck();
		}
	}

	onClientClick(node: TreeNode) {
		// console.log('Клик по клиенту:', node.data?.name);
		this.selectedClient = node.data;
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

	// Обработчик клика
	handleClick(type: string, node: TreeNode, event: MouseEvent) {
		event.stopPropagation();

		// Общий обработчик
		this.selectedNode = node;

		// Сохраняем состояние раскрытых узлов перед любыми изменениями
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}

		// Эмитим событие с данными узла
		const nodeData = node.data as TreeNodeData;
		if (nodeData && typeof nodeData.id === 'number' && nodeData.levelType) {
			this.nodeClick.emit({
				id: nodeData.id,
				levelType: nodeData.levelType,
			});
		}
	}

	// Метод, который эмитит событие (вызывается PrimeNG Tree при выборе узла)
	onNodeSelect(event: { node: TreeNode }) {
		// Сохраняем состояние раскрытых узлов
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}

		const nodeData = event.node.data as TreeNodeData;
		if (nodeData && typeof nodeData.id === 'number' && nodeData.levelType) {
			this.nodeClick.emit({
				id: nodeData.id,
				levelType: nodeData.levelType,
			});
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

		// Эмитим событие создания без id, но с clientId (для адресов)
		this.nodeClick.emit({
			levelType,
			isCreate: true,
			clientId,
		});
	}
}
