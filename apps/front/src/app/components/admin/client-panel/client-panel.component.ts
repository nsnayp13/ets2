import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	Input,
	OnChanges,
	OnInit,
	PLATFORM_ID,
	Signal,
	signal,
	SimpleChanges,
	ViewChild,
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
import { TabbedComponent, TabConfig } from './tabs-config.interface';
import { LevelPricesComponent } from './tabs/level_prices/level_prices.component';
import { ClientMeetsComponent } from './tabs/meets/client-meets/client-meets.component';
import { LoggerService } from '../../../core/services/logger.service';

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
		LevelPricesComponent,
		ClientMeetsComponent,
	],
	templateUrl: './client-panel.component.html',
	styleUrl: './client-panel.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'wh-full',
	},
})
export class ClientPanelComponent implements OnInit, OnChanges {
	private logger = inject(LoggerService);

	selectedNodeData = signal<TreeNodeData | null>(null);

	// ViewChild для дочерних компонентов через template reference variables
	@ViewChild('accountFormRef', { static: false })
	accountFormComponent?: AccountFormComponent;
	@ViewChild('clientFormRef', { static: false })
	clientFormComponent?: ClientFormComponent;
	@ViewChild('contactFormRef', { static: false })
	contactFormComponent?: ContactFormComponent;
	@ViewChild('contractorFormRef', { static: false })
	contractorFormComponent?: ContractorFormComponent;
	@ViewChild('addressFormRef', { static: false })
	addressFormComponent?: AddressFormComponent;

	// Кэш предыдущей конфигурации табов для предотвращения исчезновения табов
	private previousTabsConfig: TabConfig[] = [{ value: '0', label: 'Информация' }];

	// Предыдущий ID узла для отслеживания изменений
	private previousNodeId: number | undefined = undefined;

	// Вычисляемый сигнал для получения активного компонента с табами
	private activeTabbedComponent = computed<TabbedComponent | null>(() => {
		const nodeData = this.selectedNodeData();
		if (!nodeData) {
			return null;
		}

		// Получаем компонент на основе типа узла
		// Компоненты рендерятся только в активном табе, поэтому ViewChild должен их находить
		if (this.isAccountType()) {
			const component = this.accountFormComponent;
			if (component && typeof component.getTabsConfig === 'function') {
				return component;
			}
		} else if (this.isClientType()) {
			const component = this.clientFormComponent;
			if (component && 'getTabsConfig' in component) {
				return component;
			}
		} else if (this.isContactType()) {
			const component = this.contactFormComponent;
			if (component && 'getTabsConfig' in component) {
				return component;
			}
		} else if (this.isContractorType()) {
			const component = this.contractorFormComponent;
			if (component && 'getTabsConfig' in component) {
				return component;
			}
		} else if (this.isAddressType()) {
			const component = this.addressFormComponent;
			if (component && 'getTabsConfig' in component) {
				return component;
			}
		}
		return null;
	});

	// Вычисляемый сигнал для конфигурации табов
	tabsConfig = computed<TabConfig[]>(() => {
		const nodeData = this.selectedNodeData();
		const nodeId = nodeData?.id;
		const nodeType = nodeData?.levelType;
		const defaultTabs: TabConfig[] = [{ value: '0', label: 'Информация' }];

		// Определяем табы на основе типа узла напрямую (без зависимости от ViewChild)
		// Это гарантирует, что табы будут определены даже до инициализации компонента
		// Проверяем это ПЕРВЫМ, чтобы не зависеть от состояния компонента
		// Проверяем как через isAccountType(), так и напрямую через nodeType для надежности
		if (this.isAccountType() || nodeType === 'account') {
			// Для account-form всегда два таба: "Информация" и "Уровень цен"
			const accountTabs: TabConfig[] = [
				{ value: '0', label: 'Информация' },
				{ value: '1', label: 'Уровень цен' },
			];
			// Обновляем previousTabsConfig только если узел изменился
			const nodeChanged = nodeId !== this.previousNodeId;
			if (nodeChanged) {
				this.previousNodeId = nodeId;
				this.previousTabsConfig = accountTabs;
			}
			return accountTabs;
		}

		// Для client-form всегда два таба: "Информация" и "Встречи"
		if (this.isClientType() || nodeType === 'client') {
			const clientTabs: TabConfig[] = [
				{ value: '0', label: 'Информация' },
				{ value: '1', label: 'Встречи' },
			];
			const nodeChanged = nodeId !== this.previousNodeId;
			if (nodeChanged) {
				this.previousNodeId = nodeId;
				this.previousTabsConfig = clientTabs;
			}
			return clientTabs;
		}

		// Если узел изменился, сбрасываем предыдущую конфигурацию
		const nodeChanged = nodeId !== this.previousNodeId;
		if (nodeChanged) {
			this.previousNodeId = nodeId;
			// Сбрасываем previousTabsConfig только если узел действительно изменился
			// Это предотвратит отображение старых табов для нового узла
			this.previousTabsConfig = defaultTabs;
		}

		// Для остальных типов узлов пытаемся получить конфигурацию от компонента
		// или используем дефолтные табы
		const component = this.activeTabbedComponent();
		if (component && typeof component.getTabsConfig === 'function') {
			try {
				const config = component.getTabsConfig();
				// Если компонент вернул null, используем дефолтные табы
				if (config === null) {
					const result = defaultTabs;
					this.previousTabsConfig = result;
					return result;
				}
				// Фильтруем пустые табы (без label или value)
				const validConfig = config.filter(
					tab => tab && tab.value && tab.label && tab.label.trim() !== '',
				);
				// Если после фильтрации не осталось табов, используем дефолтные
				if (validConfig.length === 0) {
					const result = defaultTabs;
					this.previousTabsConfig = result;
					return result;
				}
				// Сохраняем новую конфигурацию
				this.previousTabsConfig = validConfig;
				return validConfig;
			} catch (error) {
				// Если произошла ошибка, возвращаем предыдущую конфигурацию
				// но только если узел не изменился
				this.logger.warn('Error getting tabs config:', error);
				if (!nodeChanged && this.previousTabsConfig.length > 0) {
					return this.previousTabsConfig;
				}
				return defaultTabs;
			}
		}

		// Если компонент еще не готов, возвращаем предыдущую конфигурацию
		// но только если узел не изменился
		if (!nodeChanged && this.previousTabsConfig.length > 0) {
			return this.previousTabsConfig;
		}

		// По умолчанию один таб "Информация"
		const result = defaultTabs;
		this.previousTabsConfig = result;
		return result;
	});

	// Функция для trackBy в *ngFor для табов
	trackByTabValue(_index: number, tab: TabConfig): string {
		return tab.value;
	}

	// Отдельный эффект для обновления выбранного таба при изменении конфигурации
	private readonly updateSelectedTabEffect = effect(() => {
		const tabs = this.tabsConfig();
		const currentTab = this.selectedTab();

		if (tabs.length > 0) {
			// Проверяем, существует ли текущая вкладка в новой конфигурации
			const tabExists = tabs.some(tab => tab.value === currentTab);

			if (!tabExists) {
				// Если текущей вкладки нет в новой конфигурации, переключаемся на первую
				const firstTabValue = tabs[0].value;
				this.selectedTab.set(firstTabValue);
			}
		}
	});

	// Выбранный таб
	selectedTab = signal<string>('0');

	// Кэш для formProps, чтобы избежать создания нового объекта при каждом вызове
	private _cachedFormProps: { id?: number; clientId?: number } | undefined = undefined;
	private _cachedFormPropsId: number | undefined = undefined;
	private _cachedFormPropsClientId: number | undefined = undefined;
	private _cachedFormPropsKey = '';

	// Вспомогательная функция для создания formProps
	private createFormProps(
		nodeData: TreeNodeData | null,
	): { id?: number; clientId?: number } | undefined {
		if (!nodeData) {
			return undefined;
		}

		// Если id === 0, это режим создания - не передаем id в форму
		const id = nodeData.id === 0 ? undefined : nodeData.id;

		// clientId может приехать, например, при создании адреса
		const clientId = (nodeData as TreeNodeData & { clientId?: number }).clientId;

		// Создаем уникальный ключ для сравнения
		const currentKey = `${id ?? 'undefined'}_${clientId ?? 'undefined'}`;

		// Если ключ не изменился, возвращаем кэшированный объект
		if (currentKey === this._cachedFormPropsKey && this._cachedFormProps !== undefined) {
			return this._cachedFormProps;
		}

		// Создаем новый объект только если значения изменились
		const result: { id?: number; clientId?: number } = {};
		if (id !== undefined) {
			result.id = id;
		}
		if (typeof clientId === 'number') {
			result.clientId = clientId;
		}

		// Обновляем кэш
		const finalResult = Object.keys(result).length > 0 ? result : undefined;
		this._cachedFormProps = finalResult;
		this._cachedFormPropsId = id;
		this._cachedFormPropsClientId = clientId;
		this._cachedFormPropsKey = currentKey;

		return finalResult;
	}

	// 2. Вычисляемые сигналы для каждого типа формы (вычисляются только когда нужны)
	accountFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (!this.isAccountType()) {
			return undefined;
		}
		return this.createFormProps(this.selectedNodeData());
	});

	clientFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (!this.isClientType()) {
			return undefined;
		}
		return this.createFormProps(this.selectedNodeData());
	});

	contactFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (!this.isContactType()) {
			return undefined;
		}
		return this.createFormProps(this.selectedNodeData());
	});

	contractorFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (!this.isContractorType()) {
			return undefined;
		}
		return this.createFormProps(this.selectedNodeData());
	});

	addressFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (!this.isAddressType()) {
			return undefined;
		}
		return this.createFormProps(this.selectedNodeData());
	});

	// Обратная совместимость (для других мест, где используется formProps)
	formProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		return this.createFormProps(this.selectedNodeData());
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

	private readonly panelSizesInput = signal<number[]>([30, 70]);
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

	onTabChange(value: string | number | undefined): void {
		if (value !== undefined) {
			const tabValue = String(value);
			this.selectedTab.set(tabValue);
			// Если активирован таб "Уровень цен" для account-form, инициализируем его
			if (tabValue === '1' && this.isAccountType() && this.accountFormComponent) {
				this.accountFormComponent.initPriceLevelTab();
			}
		}
	}

	onPriceLevelContent(event: { accountId?: number }): void {
		// Обработка события от account-form для таба "Уровень цен"
		// Здесь можно загрузить данные уровня цен для accountId
		this.logger.info('Уровень цен для accountId', event.accountId);
	}

	onTreeNodeClick(event: TreeNodeClickEvent) {
		// Сохраняем предыдущий тип узла для проверки изменения
		const previousLevelType = this.selectedNodeData()?.levelType;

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

		// Если тип узла изменился, проверяем и переключаемся на первую вкладку, если нужно
		if (previousLevelType !== event.levelType) {
			// Используем setTimeout, чтобы дать время computed сигналу tabsConfig обновиться
			setTimeout(() => {
				const tabs = this.tabsConfig();
				const currentTab = this.selectedTab();

				if (tabs.length > 0) {
					// Проверяем, существует ли текущая вкладка в новой конфигурации
					const tabExists = tabs.some(tab => tab.value === currentTab);

					if (!tabExists) {
						// Если текущей вкладки нет в новой конфигурации, переключаемся на первую
						const firstTabValue = tabs[0].value;
						this.selectedTab.set(firstTabValue);
					}
				}
			}, 0);
		}
	}
}
