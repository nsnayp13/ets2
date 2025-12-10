import { ChangeDetectionStrategy, Component, EventEmitter, input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';
import { AccountOutput, CompanyOutput, ContractorOutput } from '@common/back-gql/graphql';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';

interface ClientTreeNode extends TreeNode {
	children: TreeNode<AccountOutput | ContractorOutput>[];
}

export interface TreeCompanyPanel extends TreeNode {
	data: CompanyOutput;
	children: ClientTreeNode[];
}

@Component({
	selector: 'ets-tree-company',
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
	@Output() nodeClick = new EventEmitter<{ type: string; node: TreeNode }>();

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

		// Эмитим событие
		this.nodeClick.emit({ type: node.type || 'default', node: node });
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
		// console.log(`Клик по ${type}:`, node.label);

		// Общий обработчик
		this.selectedNode = node;

		this.nodeClick.emit({ type, node });
	}

	// Метод, который эмитит событие
	onNodeSelect(event: { type: string; node: TreeNode }) {
		this.nodeClick.emit({
			type: event.node.data?.type || 'unknown',
			node: event.node,
		});
	}
}
