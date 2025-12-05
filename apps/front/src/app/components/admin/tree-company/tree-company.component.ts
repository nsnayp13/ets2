import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';
import { AccountOutput, CompanyOutput, ContractorOutput } from '@common/back-gql/graphql';

interface ClientTreeNode extends TreeNode {
	children: TreeNode<AccountOutput | ContractorOutput>[];
}

export interface TreeCompanyPanel extends TreeNode {
	data: CompanyOutput;
	children: ClientTreeNode[];
}

@Component({
	selector: 'ets-tree-company',
	imports: [CommonModule, Tree, PrimeTemplate],
	templateUrl: './tree-company.component.html',
	styleUrl: './tree-company.component.css',
	host: { class: 'text-xs' },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeAdminComponent {
	treeData = input<TreeCompanyPanel[]>([]); // Используем CustomTreeNode из сервиса
	// treeData = input<TreeNode[]>([]); // Используем TreeNode без компании

	// ngOnInit(): void {
	// 	// Чтобы получить значение сигнала, нужно вызвать его как функцию
	// 	// console.log('🌳 Tree data: tree company', this.treeData());
	// }
}
