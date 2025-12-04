import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	OnInit,
	PLATFORM_ID,
	Signal,
	signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { TreeService } from '../../../shared/services/tree.service';
import { TreeAdminComponent } from '@ui/components/tree-admin/tree-admin.component';
import { CompanyStore } from './services/company.signal-store';
import { CompanyService } from './services/company.service';
import {
	AccountOutput,
	ClientOutput,
	CompanyOutput,
	ContractorOutput,
} from '@common/back-gql/graphql';
import { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';

interface ClientTreeNode extends TreeNode {
	children: TreeNode<AccountOutput | ContractorOutput>[];
}

export interface TreeCompanyPanel extends TreeNode {
	data: CompanyOutput;
	children: ClientTreeNode[];
}

@Component({
	selector: 'ets-client-panel',
	imports: [
		CommonModule,
		Splitter,
		Tabs,
		TabList,
		Tab,
		TabPanels,
		TabPanel,
		TreeAdminComponent,
		PrimeTemplate,
	],
	templateUrl: './client-panel.component.html',
	styleUrl: './client-panel.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientPanelComponent implements OnInit {
	// private componentProps!: { companyId: number };
	private componentProps!: { companyId: number };
	private companyId!: number;
	companyIdSignal = signal<number | null>(null);

	private readonly platformId = inject(PLATFORM_ID);
	readonly isBrowser = isPlatformBrowser(this.platformId);

	// --- TREE BUILDER ---
	private readonly treeBuilder = inject(TreeService);

	private readonly panelSizesInput = signal<number[]>([25, 35, 40]);
	readonly panelSizesValue = computed(() => this.panelSizesInput());

	// --- DATA STORE ---
	private readonly store = inject(CompanyStore);
	private readonly service = inject(CompanyService);

	// Получаем конкретные данные из store
	readonly companies = this.store.items(); // Signal<CompanyOutput[]>
	readonly dataCompany = this.store;
	// readonly treeCompany = this.treeBuilder.buildTree(this.dataCompany);

	readonly hasCompanies = computed(() => {
		const items = this.companies;
		return Array.isArray(items) ? items.length > 0 : false;
	});

	readonly treeData: Signal<TreeCompanyPanel[]> = computed(() => {
		// Получаем данные
		const data = this.store.items();

		// Преобразуем в массив объектов
		let companiesArray: CompanyOutput[] = [];

		if (Array.isArray(data)) {
			// Уже массив
			companiesArray = data;
		} else if (data && typeof data === 'object') {
			// Один объект - делаем массив из одного элемента
			companiesArray = [data];
		}

		// Теперь точно массив объектов
		return companiesArray.map(company => ({
			key: `company_${company.id}`,
			label: company.name ?? '', // Это исправит ошибку
			data: { ...company },
			children: this.buildClientNodes(company.clients || []),
			leaf: false, // ✅ Указываем, что узел имеет детей
			type: 'company',
		}));
	});

	private buildContractorNodes(contractors: ContractorOutput[]): TreeNode<ContractorOutput>[] {
		return contractors.map(contractor => ({
			key: `client_${contractor.id}`,
			data: { ...contractor },
			label: contractor.title ?? '',
			icon: 'pi pi-user',
			leaf: true,
			type: 'contractor',
		}));
	}

	private buildAccountNodes(accounts: AccountOutput[]): TreeNode<AccountOutput>[] {
		return accounts.map(account => ({
			key: `client_${account.id}`,
			data: { ...account },
			label: account.email ?? '',
			icon: 'pi pi-user',
			leaf: true,
			type: 'account',
		}));
	}

	private buildClientNodes(clients: ClientOutput[]): ClientTreeNode[] {
		return clients.map(client => ({
			key: `client_${client.id}`,
			data: { ...client },
			label: `${client.department?.title}, ${client.responsible?.shortName}`,
			icon: 'pi pi-user',
			leaf: false,
			type: 'client',
			children: [
				{
					label: 'Регистрации',
					children: this.buildAccountNodes(client.accounts || []),
					type: 'level',
				},
				{
					label: 'Контрагенты',
					children: this.buildContractorNodes(client.contractors || []),
					type: 'level',
				},
			],
		}));
	}

	constructor() {
		effect(() => {
			this.service.refetch();
		});
	}

	ngOnInit(): void {
		this.store.setData(this.store.items());
		if (this.componentProps?.companyId) {
			this.companyId = this.componentProps.companyId;
			this.companyIdSignal.set(this.componentProps.companyId);

			if (this.componentProps?.companyId) {
				this.service.initQuery(this.componentProps?.companyId);
			}
		}
	}
}
