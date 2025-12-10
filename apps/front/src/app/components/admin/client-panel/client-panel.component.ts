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
import { TreeAdminComponent } from '../tree-company/tree-company.component';
import { CompanyStore } from './services/company.signal-store';
import { CompanyService } from './services/company.service';
import {
	AccountOutput,
	AddressOutput,
	ClientOutput,
	CompanyOutput,
	ContactOutput,
	ContractorOutput,
} from '@common/back-gql/graphql';
import { TreeNode } from 'primeng/api';
import { AccountFormComponent } from './client-form/account-form.component';
import { ScrollPanel } from 'primeng/scrollpanel';

interface ClientTreeNode extends TreeNode {
	children: TreeNode<AccountOutput | ContractorOutput | ContactOutput | AddressOutput>[];
}
export interface TreeCompanyPanel extends TreeNode {
	data: CompanyOutput;
	children: ClientTreeNode[];
}
@Component({
	selector: 'ets-client-panel',
	standalone: true,
	imports: [
		CommonModule,
		Splitter,
		Tabs,
		TabList,
		Tab,
		TabPanels,
		TabPanel,
		TreeAdminComponent,
		AccountFormComponent,
		ScrollPanel,
	],
	templateUrl: './client-panel.component.html',
	styleUrl: './client-panel.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'wh-full',
	},
})
export class ClientPanelComponent implements OnInit {
	selectedId = signal<number | null>(null);

	// 2. Вычисляемый сигнал для формы (автоматически обновляется при изменении selectedId)
	formProps = computed(() => {
		const id = this.selectedId();
		return { id: id ?? undefined }; // Преобразуем null в undefined
	});

	private componentProps!: { companyId: number };
	companyIdSignal = signal<number | null>(null);

	private readonly platformId = inject(PLATFORM_ID);
	readonly isBrowser = isPlatformBrowser(this.platformId);

	private readonly panelSizesInput = signal<number[]>([25, 35, 40]);
	readonly panelSizesValue = computed(() => this.panelSizesInput());

	private readonly store = inject(CompanyStore);
	private readonly service = inject(CompanyService);

	readonly companies = this.store.items(); // Signal<CompanyOutput[]>
	readonly dataCompany = this.store;

	readonly hasCompanies = computed(() => {
		const items = this.companies;
		return Array.isArray(items) ? items.length > 0 : false;
	});

	readonly treeData: Signal<TreeCompanyPanel[]> = computed(() => {
		const data = this.store.items();

		let companiesArray: CompanyOutput[] = [];

		if (Array.isArray(data)) {
			companiesArray = data;
		} else if (data && typeof data === 'object') {
			// Один объект - делаем массив из одного элемента
			companiesArray = [data];
		}

		return companiesArray.map(company => ({
			key: `company_${company.id}`,
			label: company.name ?? '',
			data: { ...company },
			children: this.buildClientNodes(company.clients || []),
			type: 'company',
		}));
	});

	private buildContractorNodes(contractors: ContractorOutput[]): TreeNode<ContractorOutput>[] {
		return contractors.map(contractor => ({
			key: `client_${contractor.id}`,
			data: { ...contractor },
			label: contractor.title ?? '',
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

	private buildContactsNodes(contacts: ContactOutput[]): TreeNode<ContactOutput>[] {
		return contacts.map(contact => ({
			key: `contact_${contact.id}`,
			data: { ...contact },
			label: contact.phones ? String(contact.phones) : '',
			icon: 'pi pi-user',
			leaf: true,
			type: 'contact',
		}));
	}

	private buildAddressesNodes(addresses: AddressOutput[]): TreeNode<AddressOutput>[] {
		return addresses.map(address => ({
			key: `addresses_${address.id}`,
			data: { ...address },
			label: address.city ?? '',
			icon: 'pi pi-user',
			leaf: true,
			type: 'address',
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
					label: 'Контакты',
					children: this.buildContactsNodes(client.contacts || []),
					type: 'level',
				},
				{
					label: 'Адреса',
					children: this.buildAddressesNodes(client.addresses || []),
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
			this.companyIdSignal.set(this.componentProps.companyId);

			if (this.componentProps?.companyId) {
				this.service.initQuery(this.componentProps?.companyId);
			}
		}
	}

	onTreeNodeClick(event: { type: string; node: TreeNode }) {
		this.selectedId.set(event.node.data.id);
	}
}
