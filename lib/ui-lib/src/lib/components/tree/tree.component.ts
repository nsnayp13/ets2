import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';

@Component({
	selector: 'lib-tree',
	standalone: true,
	imports: [CommonModule, Tree],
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
}
