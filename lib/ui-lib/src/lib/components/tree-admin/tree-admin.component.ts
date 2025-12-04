import { ChangeDetectionStrategy, Component, computed, input, Input, OnInit, output } from '@angular/core';
import { CommonModule, JsonPipe } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from "primeng/accordion";
import { AccountOutput, CompanyOutput, ContractorOutput } from 'apps/common/back-gql/graphql';

interface ClientTreeNode extends TreeNode {
	children: TreeNode<AccountOutput | ContractorOutput>[]
}

export interface TreeCompanyPanel  extends TreeNode{
	data: CompanyOutput;
	children: ClientTreeNode[];
}



@Component({  
	selector: 'lib-tree-admin',
	imports: [CommonModule,  JsonPipe, Tree, PrimeTemplate, Accordion, AccordionPanel, AccordionHeader, AccordionContent],
	templateUrl: './tree-admin.component.html',
	styleUrl: './tree-admin.component.css',
  host: { class: 'text-xs' },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeAdminComponent implements OnInit {
  treeData = input<TreeCompanyPanel[]>([]); // Используем CustomTreeNode из сервиса

  ngOnInit(): void {
    // Чтобы получить значение сигнала, нужно вызвать его как функцию
    console.log('🌳 Tree data: tree admin', this.treeData());
  }

  // // Output события
  // nodeClick = output<{ type: string; id?: number; node: CustomTreeNode; data?: any; }>();
  // nodeExpand = output<{ type: string; id?: number; node: CustomTreeNode; }>();
  // nodeCollapse = output<{ type: string; id?: number; node: CustomTreeNode; }>();
  // companySelect = output<{ companyId: number; companyName: string; }>();
  // clientSelect = output<{ clientId: number; clientName: string; }>();
  // contactSelect = output<{ contactId: number; contactName: string; }>();
  // addressSelect = output<{ addressId: number; address: string; }>();
  // contractorSelect = output<{ contractorId: number; contractorName: string; }>();
  // serviceSelect = output<{ serviceId: number; serviceName: string; }>();

  // onNodeSelect(event: any): void {
  //   const node: CustomTreeNode = event.node;
  //   if (!node.data) return;

  //   this.nodeClick.emit({
  //     type: node.data.type,
  //     id: this.getIdFromNode(node),
  //     node: node,
  //     data: node.data
  //   });

  //   switch (node.data.type) {
  //     case 'company':
  //       this.companySelect.emit({ companyId: node.data.companyId!, companyName: node.label || '' });
  //       break;
  //     case 'client':
  //       this.clientSelect.emit({ clientId: node.data.clientId!, clientName: node.label || '' });
  //       break;
  //     case 'contact':
  //       this.contactSelect.emit({ contactId: node.data.contactId!, contactName: node.label || '' });
  //       break;
  //     case 'address':
  //       this.addressSelect.emit({ addressId: node.data.addressId!, address: node.label || '' });
  //       break;
  //     case 'contractor':
  //       this.contractorSelect.emit({ contractorId: node.data.contractorId!, contractorName: node.label || '' });
  //       break;
  //     case 'service':
  //       this.serviceSelect.emit({ serviceId: node.data.serviceId!, serviceName: node.label || '' });
  //       break;
  //   }
  // }

  // onNodeExpand(event: any): void {
  //   const node: CustomTreeNode = event.node;
  //   this.nodeExpand.emit({ type: node.data?.type || 'unknown', id: this.getIdFromNode(node), node });
  // }

  // onNodeCollapse(event: any): void {
  //   const node: CustomTreeNode = event.node;
  //   this.nodeCollapse.emit({ type: node.data?.type || 'unknown', id: this.getIdFromNode(node), node });
  // }

  // private getIdFromNode(node: CustomTreeNode): number | undefined {
  //   if (!node.data) return undefined;
  //   switch (node.data.type) {
  //     case 'company': return node.data.companyId;
  //     case 'client': return node.data.clientId;
  //     case 'contact': return node.data.contactId;
  //     case 'address': return node.data.addressId;
  //     case 'contractor': return node.data.contractorId;
  //     case 'service': return node.data.serviceId;
  //     default: return undefined;
  //   }
  // }

  hasCustomFields(node: any): boolean {
    // Проверяем только для листовых узлов
    if (!node.isLeaf) return false;

    const fields = node.customFields || {};
    return Object.values(fields).some(value =>
      value !== undefined && value !== null && value !== ''
    );
  }
  
}
