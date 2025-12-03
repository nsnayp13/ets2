import { ChangeDetectionStrategy, Component, computed, Input, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Accordion, AccordionContent, AccordionHeader, AccordionPanel } from 'primeng/accordion';

export interface FlatItem {
	id: string;
	parentId?: string | null;
	name: string;
	properties?: Record<string, any>;
}

export interface TreeNode {
	id: string;
	name: string;
	properties?: Record<string, any>;
	children: TreeNode[];
}

// Компонет в разрабоке есть аналог tree-admin
@Component({
	selector: 'lib-tree-accordion',
	imports: [CommonModule, Accordion, AccordionHeader, AccordionPanel, AccordionContent],
	templateUrl: './tree-accordion.component.html',
	styleUrl: './tree-accordion.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeAccordionComponent {
	@Input() items: FlatItem[] = [];

	// Для отслеживания активных панелей
	activePanels: Set<string> = new Set();

	objectKeys = (obj: any) => Object.keys(obj || {});

	tree: Signal<TreeNode[]> = computed(() => this.buildTree(this.items));

	// Метод для проверки активности панели
	isPanelActive(panelId: string): boolean {
		return this.activePanels.has(panelId);
	}

	// Обработчик изменения состояния аккордеона
	onAccordionChange(event: any): void {
		if (event && Array.isArray(event)) {
			this.activePanels = new Set(event);
		}
	}

	private buildTree(data: FlatItem[]): TreeNode[] {
		const map = new Map<string, TreeNode>();
		const roots: TreeNode[] = [];

		// Сначала создаем все узлы
		data.forEach(item => {
			map.set(item.id, {
				id: item.id,
				name: item.name,
				properties: item.properties,
				children: [],
			});
		});

		// Затем строим иерархию
		data.forEach(item => {
			const node = map.get(item.id)!;

			if (!item.parentId) {
				roots.push(node);
			} else {
				const parent = map.get(item.parentId);
				if (parent) {
					parent.children.push(node);
				} else {
					// Если родитель не найден, добавляем в корень
					roots.push(node);
				}
			}
		});

		return roots;
	}
}
