import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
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
export class TreeComponent {
	/**
	 * Данные дерева для отображения
	 */
	@Input() value: TreeNode[] = [];

	/**
	 * CSS классы для контейнера дерева
	 */
	@Input() styleClass = 'w-full';

	/** Событие клика по подписи узла: эмитит id узла (или key) */
	@Output() labelClick = new EventEmitter<string | number | null>();

	onLabelClick(node: TreeNode): void {
		console.log('node', node);
		const id = (node as any)?.data?.id ?? node?.key ?? null;
		this.labelClick.emit(id as string | number | null);
	}
}
