import {
	ChangeDetectionStrategy,
	Component,
	computed,
	inject,
	Input,
	OnChanges,
	OnInit,
	PLATFORM_ID,
	Signal,
	SimpleChanges,
	signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { TreeAdminComponent, TreeNodeClickEvent } from '../tree-company/tree-company.component';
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
import { AccountFormComponent } from './account-form/account-form.component';
import { ClientFormComponent } from './client-form/client-form.component';
import { ContactFormComponent } from './contact-form/contact-form.component';
import { ContractorFormComponent } from './contractor-form/contractor-form.component';
import { AddressFormComponent } from './address-form/address-form.component';
import { ScrollPanel } from 'primeng/scrollpanel';
import { Apollo } from 'apollo-angular';
import { GET_CLIENT, GetClientResponse } from './client-form/client-form.graphql';
import { map } from 'rxjs';
import { Card } from 'primeng/card';
import { SalesSummaryWidgetComponent } from './sales-summary-widget/sales-summary-widget.component';

export type TreeNodeType =
	| 'account'
	| 'client'
	| 'address'
	| 'contact'
	| 'contractor'
	| 'company'
	| 'level';

export interface TreeNodeData {
	id: number;
	levelType: TreeNodeType;
	clientId?: number; // Для создания адреса нужен clientId
	[key: string]: unknown; // Для хранения оригинальных данных
}

interface ClientTreeNode extends TreeNode {
	data: TreeNodeData;
	children: TreeNode<TreeNodeData>[];
}
export interface TreeCompanyPanel extends TreeNode {
	data: TreeNodeData;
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
		ClientFormComponent,
		ContactFormComponent,
		ContractorFormComponent,
		AddressFormComponent,
		ScrollPanel,
		Card,
		SalesSummaryWidgetComponent,
	],
	templateUrl: './client-panel.component.html',
	styleUrl: './client-panel.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'wh-full',
	},
})
export class ClientPanelComponent implements OnInit, OnChanges {
	selectedNodeData = signal<TreeNodeData | null>(null);

	// 2. Вычисляемый сигнал для формы (автоматически обновляется при изменении selectedNodeData)
	formProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		const nodeData = this.selectedNodeData();
		if (!nodeData) {
			return undefined;
		}

		// Если id === 0, это режим создания - не передаем id в форму
		const id = nodeData.id === 0 ? undefined : nodeData.id;

		const result: { id?: number; clientId?: number } = {};
		if (id !== undefined) {
			result.id = id;
		}

		// clientId может приехать, например, при создании адреса
		const clientId = (nodeData as TreeNodeData & { clientId?: number }).clientId;
		if (typeof clientId === 'number') {
			result.clientId = clientId;
		}

		// Если нет ни id, ни clientId — ничего не передаем
		return Object.keys(result).length > 0 ? result : undefined;
	});

	// Проверка, является ли выбранный узел типом 'account'
	isAccountType = computed(() => {
		const nodeData = this.selectedNodeData();
		return nodeData?.levelType === 'account';
	});

	// Проверка, является ли выбранный узел типом 'client'
	isClientType = computed(() => {
		const nodeData = this.selectedNodeData();
		return nodeData?.levelType === 'client';
	});

	// Проверка, является ли выбранный узел типом 'contact'
	isContactType = computed(() => {
		const nodeData = this.selectedNodeData();
		return nodeData?.levelType === 'contact';
	});

	// Проверка, является ли выбранный узел типом 'contractor'
	isContractorType = computed(() => {
		const nodeData = this.selectedNodeData();
		return nodeData?.levelType === 'contractor';
	});

	// Проверка, является ли выбранный узел типом 'address'
	isAddressType = computed(() => {
		const nodeData = this.selectedNodeData();
		return nodeData?.levelType === 'address';
	});

	@Input() componentProps!: { companyId?: number; clientId?: number };
	companyIdSignal = signal<number | null>(null);
	clientIdSignal = signal<number | null>(null);

	private readonly platformId = inject(PLATFORM_ID);
	readonly isBrowser = isPlatformBrowser(this.platformId);

	private readonly panelSizesInput = signal<number[]>([25, 35, 40]);
	readonly panelSizesValue = computed(() => this.panelSizesInput());

	private readonly store = inject(CompanyStore);
	private readonly service = inject(CompanyService);
	private readonly apollo = inject(Apollo);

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

		return companiesArray.map(company => {
			const { id, ...rest } = company;
			return {
				key: `company_${id}`,
				label: company.name ?? '',
				data: {
					id,
					levelType: 'company' as TreeNodeType,
					...rest,
				},
				children: this.buildClientNodes(company.clients || []),
				type: 'company',
			};
		});
	});

	private buildContractorNodes(contractors: ContractorOutput[]): TreeNode<TreeNodeData>[] {
		return contractors
			.filter(contractor => contractor.id != null)
			.map(contractor => {
				const { id, ...rest } = contractor;
				if (id == null) {
					throw new Error('Contractor id is required');
				}
				return {
					key: `contractor_${id}`,
					data: {
						id,
						levelType: 'contractor' as TreeNodeType,
						...rest,
					},
					label: contractor.title ?? '',
					leaf: true,
					type: 'contractor',
				};
			});
	}

	private buildAccountNodes(accounts: AccountOutput[]): TreeNode<TreeNodeData>[] {
		return accounts.map(account => {
			const { id, ...rest } = account;
			return {
				key: `account_${id}`,
				data: {
					id,
					levelType: 'account' as TreeNodeType,
					...rest,
				},
				label: account.email ?? '',
				icon: 'pi pi-user',
				leaf: true,
				type: 'account',
			};
		});
	}

	private buildContactsNodes(contacts: ContactOutput[]): TreeNode<TreeNodeData>[] {
		return contacts.map(contact => {
			const { id, ...rest } = contact;
			// Формируем label: имя или телефон или ID
			let label = '';
			const nameParts = [contact.name, contact.secondName, contact.lastName].filter(Boolean);
			if (nameParts.length > 0) {
				label = nameParts.join(' ');
			} else if (contact.phones && contact.phones.length > 0) {
				const firstPhone = contact.phones[0];
				label = firstPhone.phoneNumber || `Контакт #${id}`;
				if (firstPhone.ext) {
					label += ` (${firstPhone.ext})`;
				}
			} else {
				label = `Контакт #${id}`;
			}
			return {
				key: `contact_${id}`,
				data: {
					id,
					levelType: 'contact' as TreeNodeType,
					...rest,
				},
				label,
				icon: 'pi pi-user',
				leaf: true,
				type: 'contact',
			};
		});
	}

	private buildAddressesNodes(addresses: AddressOutput[]): TreeNode<TreeNodeData>[] {
		return addresses.map(address => {
			const { id, ...rest } = address;
			// AddressOutput.id это строка, преобразуем в число
			const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
			return {
				key: `address_${id}`,
				data: {
					id: numericId,
					levelType: 'address' as TreeNodeType,
					...rest,
				},
				label: address.city ?? '',
				icon: 'pi pi-user',
				leaf: true,
				type: 'address',
			};
		});
	}

	private buildClientNodes(clients: ClientOutput[]): ClientTreeNode[] {
		return clients.map(client => {
			const { id, ...rest } = client;
			const clientKey = `client_${id}`;
			return {
				key: clientKey,
				data: {
					id,
					levelType: 'client' as TreeNodeType,
					...rest,
				},
				label: `${client.department?.title}, ${client.responsible?.shortName}`,
				icon: 'pi pi-user',
				leaf: false,
				type: 'client',
				children: [
					{
						key: `${clientKey}_level_accounts`,
						label: 'Регистрации',
						children: this.buildAccountNodes(client.accounts || []),
						type: 'level',
						data: {
							id: 0,
							levelType: 'level' as TreeNodeType,
						},
					},
					{
						key: `${clientKey}_level_contacts`,
						label: 'Контакты',
						children: this.buildContactsNodes(client.contacts || []),
						type: 'level',
						data: {
							id: 0,
							levelType: 'level' as TreeNodeType,
						},
					},
					{
						key: `${clientKey}_level_addresses`,
						label: 'Адреса',
						children: this.buildAddressesNodes(client.addresses || []),
						type: 'level',
						data: {
							id: 0,
							levelType: 'level' as TreeNodeType,
						},
					},
					{
						key: `${clientKey}_level_contractors`,
						label: 'Контрагенты',
						children: this.buildContractorNodes(client.contractors || []),
						type: 'level',
						data: {
							id: 0,
							levelType: 'level' as TreeNodeType,
						},
					},
				],
			};
		});
	}

	constructor() {
		// Убрали автоматический refetch, чтобы избежать полной перерисовки дерева
		// Данные обновляются реактивно через методы addAddressToClient и updateAddressInClient
	}

	ngOnInit(): void {
		this.store.setData(this.store.items());
		this.initCompany();
	}

	private initCompany(): void {
		// Если передан clientId, сначала загружаем данные клиента
		if (this.componentProps?.clientId) {
			this.clientIdSignal.set(this.componentProps.clientId);
			this.loadClientAndInitCompany(this.componentProps.clientId);
		} else if (this.componentProps?.companyId) {
			// Если передан companyId напрямую
			this.companyIdSignal.set(this.componentProps.companyId);
			this.service.initQuery(this.componentProps.companyId);
		}
	}

	private loadClientAndInitCompany(clientId: number): void {
		this.apollo
			.query<GetClientResponse>({
				query: GET_CLIENT,
				variables: { id: clientId },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.client))
			.subscribe({
				next: client => {
					if (client?.companyId) {
						this.companyIdSignal.set(client.companyId);
						this.service.initQuery(client.companyId);
						// После загрузки компании автоматически выбираем клиента в дереве
						setTimeout(() => {
							this.selectClientInTree(clientId);
						}, 500); // Даем время на загрузку дерева
					}
				},
				error: () => {
					// Ошибка загрузки данных клиента - игнорируем, пользователь увидит пустое дерево
				},
			});
	}

	private selectClientInTree(clientId: number): void {
		// Ищем клиента в дереве и выбираем его
		const treeData = this.treeData();
		for (const company of treeData) {
			if (company.children) {
				for (const clientNode of company.children) {
					if (
						clientNode.data?.id === clientId &&
						clientNode.data?.levelType === 'client'
					) {
						this.selectedNodeData.set({
							id: clientId,
							levelType: 'client',
						});
						return;
					}
				}
			}
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		// Обрабатываем изменения componentProps после загрузки данных клиента
		if (changes['componentProps']) {
			this.initCompany();
		}
	}

	onTreeNodeClick(event: TreeNodeClickEvent) {
		// Если это событие создания новой сущности, устанавливаем id как undefined
		if (event.isCreate) {
			this.selectedNodeData.set({
				id: 0, // Используем 0 для режима создания (форма поймет, что это новый объект)
				levelType: event.levelType,
				// Для создания адреса нам нужен clientId, чтобы связать новый адрес с клиентом
				clientId: event.clientId,
			});
		} else {
			// Проверяем, что id существует
			if (event.id !== undefined) {
				this.selectedNodeData.set({
					id: event.id,
					levelType: event.levelType,
				});
			}
		}
	}
}
