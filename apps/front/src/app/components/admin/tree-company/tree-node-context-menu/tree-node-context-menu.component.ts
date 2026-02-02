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
	@Input() node!: TreeNode;
	@Input() actions: ContextMenuAction[] = [];
	@Input() isOpen = false;

	@Output() menuToggle = new EventEmitter<{ node: TreeNode; event: MouseEvent }>();
	@Output() action = new EventEmitter<{ action: string; node: TreeNode; event: MouseEvent }>();

	onToggle(event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();
		this.menuToggle.emit({ node: this.node, event });
	}

	onActionClick(action: string, event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();
		this.action.emit({ action, node: this.node, event });
	}
}
