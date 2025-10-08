import { Injectable } from '@angular/core';
import type { TreeNode } from 'primeng/api';

@Injectable({ providedIn: 'root' })
export class NodeService {
	public getFiles(): Promise<TreeNode[]> {
		const data: TreeNode[] = [
			{
				key: '0',
				label: 'Documents',
				data: 'Documents Folder',
				icon: 'pi pi-fw pi-inbox',
				children: [
					{
						key: '0-0',
						label: 'Work',
						data: 'Work Folder',
						icon: 'pi pi-fw pi-cog',
						children: [
							{
								key: '0-0-0',
								label: 'Expenses.doc',
								icon: 'pi pi-fw pi-file',
								data: 'Expenses Document',
							},
							{
								key: '0-0-1',
								label: 'Resume.doc',
								icon: 'pi pi-fw pi-file',
								data: 'Resume Document',
							},
						],
					},
					{
						key: '0-1',
						label: 'Home',
						data: 'Home Folder',
						icon: 'pi pi-fw pi-home',
						children: [
							{
								key: '0-1-0',
								label: 'Invoices.txt',
								icon: 'pi pi-fw pi-file',
								data: 'Invoices for this month',
							},
						],
					},
				],
			},
		];
		return Promise.resolve(data);
	}
}
