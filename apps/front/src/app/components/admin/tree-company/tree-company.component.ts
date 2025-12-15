import { ChangeDetectionStrategy, Component, EventEmitter, input, Output } from '@angular/core';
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

	// ngOnInit(): void {
	// 	// console.log('🌳 Tree data: tree company', this.treeData());
	// }

	selectedNode: TreeNode | null = null;
	selectedClient: unknown = null;

	// Добавьте EventEmitter если нужно
	@Output() nodeClick = new EventEmitter<TreeNodeClickEvent>();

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
	}

	onClientClick(node: TreeNode) {
		// console.log('Клик по клиенту:', node.data?.name);
		this.selectedClient = node.data;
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

		// Эмитим событие создания без id
		this.nodeClick.emit({
			levelType,
			isCreate: true,
		});
	}
}
