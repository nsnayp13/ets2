import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	Input,
	Output,
	OnChanges,
	SimpleChanges,
	HostBinding,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';

@Component({
	selector: 'lib-tree',
	standalone: true,
	imports: [CommonModule, Tree, PrimeTemplate],
	templateUrl: './tree.component.html',
	styleUrls: ['./tree.component.scss'],
	host: { class: 'text-xs' },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeComponent implements OnChanges {
	/**
	 * Данные дерева для отображения
	 */
	@Input() value: TreeNode[] = [];

	/**
	 * CSS классы для контейнера дерева
	 */
	@Input() styleClass = 'w-full';

	// Настраиваемые переменные для синих оттенков выделения
	@Input() selectedBackground = '#eff6ff';
	@Input() selectedColor = '#000';
	@Input() tabPadding: string | null = null; // пример: '8px 12px'

	@HostBinding('style.--lib-tree-selected-bg') get hostSelectedBg() {
		return this.selectedBackground;
	}
	@HostBinding('style.--lib-tree-selected-color') get hostSelectedColor() {
		return this.selectedColor;
	}
	@HostBinding('style.--p-tabs-tab-padding') get hostTabPadding() {
		return this.tabPadding ?? undefined;
	}

	/** Режим выбора и подсветка */
	@Input() selectionMode: 'single' | 'multiple' | 'checkbox' | null = 'single';
	@Input() highlightOnSelect = true;

	/** Выбранный узел для подсветки */
	selection: TreeNode | null = null;

	/** Событие клика по подписи узла: эмитит id узла (или key) */
	@Output() labelClick = new EventEmitter<string | number | null>();

	onLabelClick(node: TreeNode): void {
		const id = this.extractNodeId(node);
		this.labelClick.emit(id);
	}

	ngOnChanges(changes: SimpleChanges): void {
		if ('value' in changes && Array.isArray(this.value) && this.value.length > 0) {
			// Expand the chain of FIRST elements: root[0] -> children[0] -> ... (0,0,0,...)
			const root = this.value[0];
			const path = this.findFirstChain(root);
			for (const n of path) {
				(n as any).expanded = true;
			}
			this.selection = path[path.length - 1] ?? root;
			this.onLabelClick(this.selection);
		}
	}

	onNodeSelect(event: { node: TreeNode }): void {
		this.onLabelClick(event.node);
	}

	private findFirstChain(node: TreeNode | undefined): TreeNode[] {
		if (!node) return [];
		const path: TreeNode[] = [node];
		let current: TreeNode | undefined = node;
		while (current && Array.isArray(current.children) && current.children.length > 0) {
			const firstChild = current.children[0] as TreeNode;
			path.push(firstChild);
			current = firstChild;
		}
		return path;
	}

	private extractNodeId(node: TreeNode): string | number | null {
		const data = node.data as { id?: string | number } | undefined;
		const key = node.key as string | number | undefined;
		return (data?.id ?? key ?? null) as string | number | null;
	}
}
