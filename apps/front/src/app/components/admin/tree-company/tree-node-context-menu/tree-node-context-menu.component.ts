import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { TreeNode } from 'primeng/api';

export interface ContextMenuAction {
	label: string;
	action: string;
}

@Component({
	selector: 'ets-tree-node-context-menu',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './tree-node-context-menu.component.html',
	styleUrl: './tree-node-context-menu.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeNodeContextMenuComponent {
	@Input() node: TreeNode | null = null;
	@Input() actions: ContextMenuAction[] = [];
	@Input() isOpen = false;
	/**
	 * Размер меню и триггера:
	 * - 's'  — маленькая кнопка (дерево)
	 * - 'm'  — средняя (по умолчанию)
	 * - 'xl' — крупная
	 */
	@Input() size: 's' | 'm' | 'xl' = 's';

	@Output() menuToggle = new EventEmitter<{ node: TreeNode; event: MouseEvent }>();
	@Output() action = new EventEmitter<{ action: string; node: TreeNode; event: MouseEvent }>();

	get triggerClasses(): string {
		// Базовые классы + модификаторы по size
		const base =
			'bg-gray-200 cursor-pointer hover:bg-gray-300 flex justify-center items-center rounded-full';

		if (this.size === 'xl') {
			return `${base} h-6 w-6 text-gray-800 text-[12px] font-semibold`;
		}

		if (this.size === 'm') {
			return `${base} h-5 w-5 text-gray-800 text-[11px] font-semibold`;
		}

		// 's' по умолчанию — как в дереве
		return `${base} h-4 w-4 text-gray-700 text-[10px]`;
	}

	get menuClasses(): string {
		// Базовые классы меню + ширина по size
		const base =
			'absolute right-0 top-5 z-20 bg-white border border-gray-200 rounded shadow-md text-xs py-1';

		if (this.size === 'xl') {
			return `${base} min-w-[200px]`;
		}

		if (this.size === 'm') {
			return `${base} min-w-[160px]`;
		}

		// 's' по умолчанию
		return `${base} min-w-[140px]`;
	}

	onToggle(event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();
		// Для случаев, когда node может быть null (например, меню компании), пробрасываем null как any.
		this.menuToggle.emit({ node: this.node as TreeNode, event });
	}

	onActionClick(action: string, event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();
		this.action.emit({ action, node: this.node as TreeNode, event });
	}
}
