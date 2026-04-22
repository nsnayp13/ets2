import {
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	HostListener,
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
import { FormsModule } from '@angular/forms';
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { TooltipModule } from 'primeng/tooltip';
import { ButtonModule } from 'primeng/button';
import { Popover } from 'primeng/popover';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { TreeAdminComponent, ClientTreeNode } from '../tree-company/tree-company.component';
import { CompanyStore } from './services/company.signal-store';
import { CompanyService } from './services/company.service';
import {
	AccountOutput,
	AddressOutput,
	ClientOutput,
	CompanyOutput,
	ContactOutput,
	ContractorOutput,
	RealizationFilterInput,
} from '@common/back-gql/graphql';
import { TreeNode } from 'primeng/api';
import { AccountFormComponent } from './account-form/account-form.component';
import { ClientFormComponent } from './client-form/client-form.component';
import { ContactFormComponent } from './contact-form/contact-form.component';
import { ContractorFormComponent } from './contractor-form/contractor-form.component';
import { AddressFormComponent } from './address-form/address-form.component';
import { ScrollPanel } from 'primeng/scrollpanel';
import { SelectModule } from 'primeng/select';
import { ClientMeetsComponent } from './tabs/meets/client-meets/client-meets.component';
import { Apollo } from 'apollo-angular';
import { GET_CLIENT, GetClientResponse } from './client-form/client-form.graphql';
import { map } from 'rxjs';
import { LevelPricesComponent } from './tabs/level_prices/level_prices.component';
import { LoggerService } from '../../../core/services/logger.service';
import { SalesSummaryWidgetComponent } from './sales-summary-widget/sales-summary-widget.component';
import { ClientHistoryComponent } from './tabs/client-history/client-history.component';
import { BonusProgramComponent } from './tabs/bonus-program/bonus-program.component';
import { CompanyNameEditorComponent } from './company-name-editor/company-name-editor.component';
import { MoveContractorFormComponent } from './move-contractor-form/move-contractor-form.component';
import { DepartmentFormComponent } from './department-form/department-form.component';
import { RealizationsTableComponent } from '../realizations-table/realizations-table.component';
import {
	TreeNodeType,
	PANEL_COMPONENT_NAME,
	TreeNodeData,
	LayoutState,
	TreeClickEvent,
	ComponentProps,
} from './client-panel.types';

type NodeLevelType = 'account' | 'client' | 'contact' | 'contractor' | 'address';

/** Конфиг по типу узла: экран по умолчанию при клике */
const NODE_TYPE_PANEL_CONFIG: Record<NodeLevelType, { defaultClick: PANEL_COMPONENT_NAME }> = {
	client: {
		defaultClick: PANEL_COMPONENT_NAME.TAB_CLIENT_INFO,
	},
	address: {
		defaultClick: PANEL_COMPONENT_NAME.ADDRESS_FORM,
	},
	contact: {
		defaultClick: PANEL_COMPONENT_NAME.CONTACT_FORM,
	},
	account: {
		defaultClick: PANEL_COMPONENT_NAME.TAB_ACCOUNT_INFO,
	},
	contractor: {
		defaultClick: PANEL_COMPONENT_NAME.CONTRACTOR_FORM,
	},
};

/** Группа экрана: для отображения блока табов аккаунта или клиента */
const PANEL_GROUP: Partial<Record<PANEL_COMPONENT_NAME, 'account' | 'client'>> = {
	[PANEL_COMPONENT_NAME.TAB_ACCOUNT_INFO]: 'account',
	[PANEL_COMPONENT_NAME.TAB_ACCOUNT_PRICES]: 'account',
	[PANEL_COMPONENT_NAME.TAB_CLIENT_INFO]: 'client',
	[PANEL_COMPONENT_NAME.TAB_CLIENT_MEETS]: 'client',
	[PANEL_COMPONENT_NAME.TAB_CLIENT_HISTORY]: 'client',
	[PANEL_COMPONENT_NAME.TAB_CLIENT_BONUSES]: 'client',
	[PANEL_COMPONENT_NAME.TAB_CLIENT_REALIZATIONS]: 'client',
	/** Оставлено для обратной совместиости (редирект на TAB_CLIENT_INFO в activeComponent) */
	[PANEL_COMPONENT_NAME.TAB_CLIENT_RATING]: 'client',
};

// ClientTreeNode импортируется из tree-company.component.ts
@Component({
	selector: 'ets-client-panel',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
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
		SelectModule,
		LevelPricesComponent,
		ClientMeetsComponent,
		SalesSummaryWidgetComponent,
		ClientHistoryComponent,
		TooltipModule,
		ButtonModule,
		ButtonComponent,
		Popover,
		BonusProgramComponent,
		CompanyNameEditorComponent,
		MoveContractorFormComponent,
		DepartmentFormComponent,
		RealizationsTableComponent,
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

	@ViewChild('companyPopover', { static: false }) companyPopover!: Popover;
	@ViewChild('companyPopoverButton', { static: false })
	companyPopoverButton!: ElementRef<HTMLElement>;

	/**
	 * АРХИТЕКТУРА LAYOUTSTATE:
	 *
	 * LayoutState - это единый источник правды для состояния UI панели клиента.
	 * Он контролирует ДВА аспекта одновременно:
	 *
	 * 1. component: Что показать СПРАВА (какую форму/таб + данные для неё)
	 *    - name: имя компонента (например, TAB_CLIENT_INFO, CONTACT_FORM)
	 *    - props: данные для компонента (id, clientId, companyId, etc.)
	 *
	 * 2. highlightedNode?: Что подсветить СЛЕВА в дереве (опционально)
	 *    - id: идентификатор узла дерева
	 *    - levelType: тип узла (client, contact, address, etc.)
	 *
	 * ПОТОК ДАННЫХ:
	 * TreeComponent эмитит TreeClickEvent
	 *   → ClientPanel.buildLayoutState() формирует LayoutState из события
	 *   → layoutState.set() обновляет состояние
	 *   → computed свойства автоматически реагируют
	 *   → компоненты получают данные через panelProps()
	 *
	 * ПРЕИМУЩЕСТВА:
	 * - Нет дублирования данных (было: selectedNodeData + componentParams + formProps)
	 * - Легко открыть форму независимо от дерева (highlightedNode опциональный)
	 * - Все computed свойства пересчитываются автоматически при изменении
	 */
	layoutState = signal<LayoutState | null>(null);

	/** Для шаблона: сравнение по экрану без опечаток */
	readonly panelNames = PANEL_COMPONENT_NAME;

	/**
	 * Имя текущего активного компонента справа
	 * Computed от layoutState.component.name.
	 * TAB_CLIENT_RATING перенаправляется на TAB_CLIENT_INFO (вкладка «Оценка» удалена).
	 */
	activeComponent = computed<PANEL_COMPONENT_NAME | null>(() => {
		const name = this.layoutState()?.component.name ?? null;
		return name === PANEL_COMPONENT_NAME.TAB_CLIENT_RATING
			? PANEL_COMPONENT_NAME.TAB_CLIENT_INFO
			: name;
	});

	/**
	 * Пропсы для текущего компонента (id, clientId, companyId)
	 * Передаются напрямую в формы через [componentProps]="panelProps()"
	 */
	panelProps = computed<ComponentProps | undefined>(() => this.layoutState()?.component.props);

	/**
	 * Группа панели (account/client) для определения какой блок табов показать
	 */
	panelGroup = computed<'account' | 'client' | null>(() => {
		const name = this.activeComponent();
		if (!name) return null;
		return PANEL_GROUP[name] ?? null;
	});

	/** Показывать блок табов аккаунта (Информация / Уровень цен) */
	isAccountPanel = computed(() => this.panelGroup() === 'account');

	/** Показывать блок табов клиента (Информация / Встречи / История / Бонусы) */
	isClientPanel = computed(() => this.panelGroup() === 'client');

	/** Есть ли активный компонент */
	hasFormType = computed(() => !!this.activeComponent());

	isAccountFormEditMode(): boolean {
		return this.panelProps()?.id == null;
	}

	isContactFormEditMode(): boolean {
		return this.panelProps()?.id == null;
	}

	isContractorFormEditMode(): boolean {
		return this.panelProps()?.id == null;
	}

	isAddressFormEditMode(): boolean {
		const id = this.panelProps()?.id;
		return id == null || id === 0;
	}

	readonly realizationFilter = computed<Partial<RealizationFilterInput> | null>(() => {
		const clientId = this.panelProps()?.id;
		if (!clientId || typeof clientId !== 'number') {
			return null;
		}
		return {
			clientIds: [clientId],
		};
	});

	/**
	 * Специальные пропсы для виджетов суммаризации продаж
	 * Преобразует id → { id, clientId } для обратной совместимости
	 */
	salesSummaryProps = computed<{ id: number; clientId: number } | null>(() => {
		const props = this.panelProps();
		const id = props?.id;
		if (!id) {
			return null;
		}
		return {
			id: id,
			clientId: id,
		};
	});

	@Input() componentProps!: { companyId?: number; clientId?: number };
	companyIdSignal = signal<number | null>(null);
	clientIdSignal = signal<number | null>(null);

	private readonly platformId = inject(PLATFORM_ID);
	readonly isBrowser = isPlatformBrowser(this.platformId);

	private readonly panelSizesInput = signal<number[]>([40, 60]);
	readonly panelSizesValue = computed(() => this.panelSizesInput());

	private readonly store = inject(CompanyStore);
	private readonly service = inject(CompanyService);
	private readonly apollo = inject(Apollo);

	// Редактирование названия компании (состояние для CompanyNameEditorComponent)
	isEditingCompanyName = signal<boolean>(false);

	// Контекстное меню для компании (рядом с названием)
	isCompanyMenuOpen = signal<boolean>(false);

	readonly companies = this.store.items(); // Signal<CompanyOutput[]>
	readonly dataCompany = this.store;

	readonly hasCompanies = computed(() => {
		const items = this.companies;
		return Array.isArray(items) ? items.length > 0 : false;
	});

	// Полная модель компании/компаний для доступа в шаблоне
	readonly company = computed<CompanyOutput | null>(() => {
		const items = this.store.items();
		let companiesArray: CompanyOutput[] = [];

		if (Array.isArray(items)) {
			companiesArray = items;
		} else if (items && typeof items === 'object') {
			companiesArray = [items];
		}

		// Если компания одна - возвращаем объект, если несколько - массив, если нет - null
		if (companiesArray.length === 0) {
			return null;
		} else {
			return companiesArray[0];
		}
	});

	// Геттеры для баллов (для правильной типизации в шаблоне)
	readonly loyaltyScope = computed(() => {
		const comp = this.company();
		return comp?.loyaltyScope ?? null;
	});

	readonly ozonScope = computed(() => {
		const comp = this.company();
		return comp?.ozonScope ?? null;
	});

	readonly treeData: Signal<ClientTreeNode[]> = computed(() => {
		const data = this.store.items();

		let companiesArray: CompanyOutput[] = [];

		if (Array.isArray(data)) {
			companiesArray = data;
		} else if (data && typeof data === 'object') {
			// Один объект - делаем массив из одного элемента
			companiesArray = [data];
		}

		// Собираем всех клиентов из всех компаний в один массив
		const allClients: ClientOutput[] = [];
		for (const company of companiesArray) {
			if (company.clients && Array.isArray(company.clients)) {
				allClients.push(...company.clients);
			}
		}

		// Возвращаем массив клиентов напрямую, без уровня company
		return this.buildClientNodes(allClients);
	});

	// Флаг отображения ID в дереве слева
	showIdsInTree = signal(false);

	toggleShowIds(): void {
		this.showIdsInTree.update(v => !v);
	}

	// Копирование ссылки на текущую компанию в буфер обмена
	copyCompanyLink(): void {
		if (!this.isBrowser) {
			return;
		}

		const company = this.company();
		const companyId = company?.id ?? this.companyIdSignal();
		if (!companyId) {
			return;
		}

		const baseUrl = window.location.origin;
		const url = `${baseUrl}/admin/layout/Client?fullScreen=true&companyId=${companyId}`;

		if (navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard
				.writeText(url)
				.catch(error => this.logger.error('[ClientPanel] Copy company link error:', error));
		}
	}

	openLegacyCompanyCard(): void {
		if (!this.isBrowser) {
			return;
		}

		const companyId = this.company()?.id ?? this.companyIdSignal();
		if (!companyId) {
			return;
		}

		const legacyUrl = `https://etsgroup.ru/companyForm?fullScreen=true&companyId=${companyId}`;
		window.open(legacyUrl, '_blank', 'noopener,noreferrer');
	}

	private buildContractorNodes(contractors: ContractorOutput[]): TreeNode<TreeNodeData>[] {
		// Создаем копию массива и сортируем по title (без мутации исходного массива)
		const sortedContractors = [...contractors]
			.filter(contractor => contractor.id != null)
			.sort((a, b) => {
				const titleA = a.title?.toLowerCase() ?? '';
				const titleB = b.title?.toLowerCase() ?? '';
				return titleA.localeCompare(titleB);
			});

		return sortedContractors.map(contractor => {
			const { id, ...rest } = contractor;
			if (id == null) {
				throw new Error('Contractor id is required');
			}
			// Формируем label: title -> fullName/ФИО -> ИНН -> fallback по ID
			const fio = [contractor.lastName, contractor.firstName, contractor.secondName]
				.filter(Boolean)
				.join(' ');
			let label = contractor.title ?? contractor.fullName ?? fio;
			if (contractor.inn) {
				label += label ? ` (ИНН: ${contractor.inn})` : `ИНН: ${contractor.inn}`;
			}
			if (!label) {
				label = `Контрагент #${id}`;
			}
			return {
				key: `contractor_${id}`,
				data: {
					id,
					levelType: 'contractor' as TreeNodeType,
					...rest,
				},
				label,
				leaf: true,
				type: 'contractor',
			};
		});
	}

	/**
	 * Формирует LayoutState из события клика по дереву
	 *
	 * Это ключевой метод архитектуры: он преобразует простое событие от дерева
	 * в полноценное состояние UI, определяя:
	 * - Какой компонент открыть (на основе конфигурации NODE_TYPE_PANEL_CONFIG)
	 * - Какие данные передать компоненту (id, clientId, и т.д.)
	 * - Какой узел подсветить в дереве
	 *
	 * @param event - Событие клика от TreeComponent
	 * @returns Полноценный LayoutState для обновления UI
	 */
	private buildLayoutState(event: TreeClickEvent): LayoutState {
		const config = NODE_TYPE_PANEL_CONFIG[event.levelType as NodeLevelType];
		// Кнопка «+» у «Регистрации»: открываем форму создания аккаунта с clientId из additionalData
		const isCreateAccount =
			event.action === 'create' &&
			event.levelType === 'account' &&
			event.additionalData?.['clientId'] != null;
		// Кнопка «+» у «Контакты»: открываем форму создания контакта с clientId из additionalData
		const isCreateContact =
			event.action === 'create' &&
			event.levelType === 'contact' &&
			event.additionalData?.['clientId'] != null;
		// Кнопка «+» у «Контрагенты»: открываем форму создания контрагента с clientId из additionalData
		const isCreateContractor =
			event.action === 'create' &&
			event.levelType === 'contractor' &&
			event.additionalData?.['clientId'] != null;
		const componentName =
			event.menuActionName ??
			(isCreateAccount
				? PANEL_COMPONENT_NAME.ACCOUNT_CREATE
				: isCreateContact
					? PANEL_COMPONENT_NAME.CONTACT_CREATE
					: isCreateContractor
						? PANEL_COMPONENT_NAME.CONTRACTOR_CREATE
						: config?.defaultClick);

		if (!componentName) {
			throw new Error(`No component configured for levelType: ${event.levelType}`);
		}

		const props: ComponentProps = {};

		// Создание аккаунта: clientId из additionalData (кнопка «+») или из nodeId (контекстное меню по клиенту)
		if (componentName === PANEL_COMPONENT_NAME.ACCOUNT_CREATE) {
			props.clientId =
				(event.additionalData?.['clientId'] as number) ?? event.nodeId ?? undefined;
		} else if (componentName === PANEL_COMPONENT_NAME.CONTACT_CREATE) {
			props.clientId =
				(event.additionalData?.['clientId'] as number) ?? event.nodeId ?? undefined;
		} else if (componentName === PANEL_COMPONENT_NAME.CONTRACTOR_CREATE) {
			props.clientId =
				(event.additionalData?.['clientId'] as number) ?? event.nodeId ?? undefined;
		} else if (componentName === PANEL_COMPONENT_NAME.CONTRACTOR_FORM) {
			if (event.action !== 'create' && event.nodeId !== undefined) {
				props.id = event.nodeId;
			}
			props.clientId =
				(event.additionalData?.['clientId'] as number) ??
				(event.levelType === 'client' ? event.nodeId : undefined);
		} else {
			if (event.action !== 'create' && event.nodeId !== undefined) {
				props.id = event.nodeId;
			}
			if (componentName === PANEL_COMPONENT_NAME.MOVE_CONTRACTOR && event.levelType) {
				props['levelType'] = event.levelType;
			}
			if (event.additionalData) {
				Object.assign(props, event.additionalData);
			}
		}

		return {
			component: {
				name: componentName,
				props,
			},
			highlightedNode: {
				id: event.nodeId,
				levelType: event.levelType,
			},
		};
	}

	onTreeMenuAction(event: { action: string; nodeData: TreeNodeData }): void {
		const action = event.action as PANEL_COMPONENT_NAME;

		// Специальные действия, не открывающие панель
		if (action === PANEL_COMPONENT_NAME.COPY_CLIENT_LINK) {
			const clientId = event.nodeData.id;
			if (!clientId || !this.isBrowser) {
				return;
			}

			const baseUrl = window.location.origin;
			const url = `${baseUrl}/admin/client/${clientId}`;

			if (navigator.clipboard && navigator.clipboard.writeText) {
				navigator.clipboard
					.writeText(url)
					.catch(error =>
						this.logger.error('[ClientPanel] Copy client link error:', error),
					);
			}
			return;
		}

		// Для остальных действий формируем TreeClickEvent и обрабатываем через onTreeNodeClick
		const clickEvent: TreeClickEvent = {
			nodeId: event.nodeData.id,
			levelType: event.nodeData.levelType,
			action: 'contextMenu',
			menuActionName: action,
		};

		this.onTreeNodeClick(clickEvent);
	}

	private buildAccountNodes(accounts: AccountOutput[]): TreeNode<TreeNodeData>[] {
		const sortedAccounts = [...accounts].sort((a, b) => {
			const emailA = a.email?.toLowerCase() ?? '';
			const emailB = b.email?.toLowerCase() ?? '';
			return emailA.localeCompare(emailB);
		});

		return sortedAccounts.map(account => {
			const { id, ...rest } = account;
			return {
				key: `account_${id}`,
				data: {
					id,
					levelType: 'account' as TreeNodeType,
					...rest,
				},
				label: account.email ?? '',
				leaf: true,
				type: 'account',
			};
		});
	}

	private buildContactsNodes(contacts: ContactOutput[]): TreeNode<TreeNodeData>[] {
		// Создаем копию массива и сортируем по полному имени (без мутации исходного массива)
		const sortedContacts = [...contacts].sort((a, b) => {
			// Формируем полное имя для сравнения
			const namePartsA = [a.name, a.secondName, a.lastName].filter(Boolean);
			const namePartsB = [b.name, b.secondName, b.lastName].filter(Boolean);

			const fullNameA =
				namePartsA.length > 0
					? namePartsA.join(' ').toLowerCase()
					: (a.phones?.[0]?.phoneNumber?.toLowerCase() ?? `контакт #${a.id}`);
			const fullNameB =
				namePartsB.length > 0
					? namePartsB.join(' ').toLowerCase()
					: (b.phones?.[0]?.phoneNumber?.toLowerCase() ?? `контакт #${b.id}`);

			return fullNameA.localeCompare(fullNameB);
		});

		return sortedContacts.map(contact => {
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

				leaf: true,
				type: 'contact',
			};
		});
	}

	private buildAddressesNodes(addresses: AddressOutput[]): TreeNode<TreeNodeData>[] {
		// Вспомогательная функция для получения текста адреса для сортировки и отображения
		const getAddressText = (address: AddressOutput): string => {
			return address.addressCustom ?? address.addressString ?? address.city ?? '';
		};

		// Создаем копию массива и сортируем по addressCustom/addressString/city (без мутации исходного массива)
		const sortedAddresses = [...addresses].sort((a, b) => {
			const textA = getAddressText(a).toLowerCase();
			const textB = getAddressText(b).toLowerCase();
			return textA.localeCompare(textB);
		});

		return sortedAddresses.map(address => {
			const { id, ...rest } = address;
			// AddressOutput.id это строка, преобразуем в число
			const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
			// Используем addressCustom или addressString или city для label
			const label = getAddressText(address);
			return {
				key: `address_${id}`,
				data: {
					id: numericId,
					levelType: 'address' as TreeNodeType,
					...rest,
				},
				label,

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
				label: `${client.department?.title}, ${client.responsible?.fullName}`,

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
							clientId: id,
							companyId: client.company?.id ?? undefined,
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
							clientId: id,
							companyId: client.company?.id ?? undefined,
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
							clientId: id,
							companyId: client.company?.id ?? undefined,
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
							clientId: id,
							companyId: client.company?.id ?? undefined,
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
		const treeData = this.treeData();
		for (const clientNode of treeData) {
			if (clientNode.data?.id === clientId && clientNode.data?.levelType === 'client') {
				const props: ComponentProps = { id: clientId };
				this.layoutState.set({
					component: {
						name: NODE_TYPE_PANEL_CONFIG.client.defaultClick,
						props,
					},
					highlightedNode: {
						id: clientId,
						levelType: 'client',
					},
				});
				return;
			}
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		// Обрабатываем изменения componentProps после загрузки данных клиента
		if (changes['componentProps']) {
			this.initCompany();
		}
	}

	/**
	 * Переключает таб внутри группы табов (Account или Client)
	 * Обновляет только component.name, сохраняя props и highlightedNode
	 *
	 * @param value - Новое имя таба из PANEL_COMPONENT_NAME
	 */
	setPanelView(value: string | number | undefined): void {
		if (value === undefined) return;
		const name = String(value) as PANEL_COMPONENT_NAME;
		const current = this.layoutState();
		if (!current) return;

		// Обновляем только имя компонента, сохраняя пропсы и highlightedNode
		this.layoutState.set({
			...current,
			component: {
				...current.component,
				name,
			},
		});
	}

	/**
	 * Единая точка открытия панели из любого места (кнопки, программно)
	 * Создает новый LayoutState с указанными параметрами
	 *
	 * @param params - Параметры для создания LayoutState
	 */
	openPanel(params: {
		name: PANEL_COMPONENT_NAME;
		id?: number;
		levelType: TreeNodeType;
		clientId?: number;
	}): void {
		const props: ComponentProps = {
			id: params.id,
			clientId: params.clientId,
		};

		this.layoutState.set({
			component: {
				name: params.name,
				props,
			},
			highlightedNode: {
				id: params.id,
				levelType: params.levelType,
			},
		});
	}

	/**
	 * Обработчик кликов по дереву - главная точка входа от TreeComponent
	 * Преобразует событие клика в LayoutState и обновляет UI
	 *
	 * @param event - TreeClickEvent от tree-company компонента
	 */
	onTreeNodeClick(event: TreeClickEvent): void {
		const layoutState = this.buildLayoutState(event);

		this.logger.info('[ClientPanel] Tree node click:', {
			event,
			layoutState,
		});

		this.layoutState.set(layoutState);
	}

	// Методы для редактирования названия компании (состояние для CompanyNameEditorComponent)
	startEditingCompanyName(): void {
		this.isEditingCompanyName.set(true);
	}

	cancelEditingCompanyName(): void {
		this.isEditingCompanyName.set(false);
	}

	onCompanyNameSaved(_newName: string): void {
		this.service.refetch();
		this.isEditingCompanyName.set(false);
	}

	/** Callback после сохранения/создания аккаунта — обновить дерево */
	onAccountFormCallback(): () => void {
		return () => this.service.refetch();
	}

	/** Callback после создания контакта — обновить дерево */
	onContactFormCallback(): () => void {
		return () => this.service.refetch(true);
	}

	/** После создания адреса открываем его в режиме редактирования (кнопка "Сохранить"). */
	onAddressCreated(): (created: AddressOutput) => void {
		return created => {
			const rawId = (created as unknown as { id?: string | number | null })?.id;
			const addressId =
				typeof rawId === 'string'
					? Number.parseInt(rawId, 10)
					: typeof rawId === 'number'
						? rawId
						: null;
			const currentProps = this.panelProps();
			const clientId = currentProps?.clientId ?? currentProps?.id;

			if (addressId != null && Number.isFinite(addressId)) {
				this.layoutState.set({
					component: {
						name: PANEL_COMPONENT_NAME.ADDRESS_FORM,
						props: {
							id: addressId,
							clientId: typeof clientId === 'number' ? clientId : undefined,
						},
					},
					highlightedNode: {
						id: addressId,
						levelType: 'address',
					},
				});
			}

			this.service.refetch(true);
		};
	}

	/** После создания контрагента открываем его в режиме редактирования (кнопка "Сохранить"). */
	onContractorCreated(): (created: ContractorOutput) => void {
		return created => {
			const contractorId = created?.id ?? null;
			const currentProps = this.panelProps();
			const clientId = currentProps?.clientId ?? currentProps?.id;

			if (contractorId != null) {
				this.layoutState.set({
					component: {
						name: PANEL_COMPONENT_NAME.CONTRACTOR_FORM,
						props: {
							id: contractorId,
							clientId: typeof clientId === 'number' ? clientId : undefined,
						},
					},
					highlightedNode: {
						id: contractorId,
						levelType: 'contractor',
					},
				});
			}

			this.service.refetch(true);
		};
	}

	/**
	 * Открытие/закрытие контекстного меню компании (рядом с названием)
	 */
	toggleCompanyMenu(event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();
		this.isCompanyMenuOpen.update(v => !v);
	}

	/**
	 * Переключение popover для меню компании
	 */
	toggleCompanyPopover(event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();
		if (this.companyPopover && this.companyPopoverButton) {
			// Устанавливаем target для popover (кнопка)
			const buttonElement =
				this.companyPopoverButton.nativeElement ||
				(this.companyPopoverButton as unknown as { el?: { nativeElement?: HTMLElement } })
					?.el?.nativeElement;
			if (buttonElement) {
				this.companyPopover.target = buttonElement;
			}
			this.companyPopover.toggle(event);
		}
	}

	// Адаптер для TreeNodeContextMenuComponent (получает { node, event })
	toggleCompanyMenuFromMenu(payload: { node: TreeNode | null; event: MouseEvent }): void {
		this.toggleCompanyMenu(payload.event);
	}

	/**
	 * Открыть форму создания подразделения для текущей компании из верхнего меню
	 */
	openCreateDepartmentFromCompany(event: MouseEvent): void {
		event.stopPropagation();
		event.preventDefault();

		const currentCompanyId = this.company()?.id ?? this.companyIdSignal();
		if (!currentCompanyId) {
			return;
		}

		this.layoutState.set({
			component: {
				name: PANEL_COMPONENT_NAME.DEPARTMENT_FORM,
				props: {
					companyId: currentCompanyId,
				},
			},
			highlightedNode: {
				id: currentCompanyId,
				levelType: 'company',
			},
		});

		this.isCompanyMenuOpen.set(false);
		if (this.companyPopover) {
			this.companyPopover.hide();
		}
	}

	// Адаптер для TreeNodeContextMenuComponent (получает { action, node, event })
	onCompanyMenuAction(payload: {
		action: string;
		node: TreeNode | null;
		event: MouseEvent;
	}): void {
		if (payload.action === PANEL_COMPONENT_NAME.DEPARTMENT_FORM) {
			this.openCreateDepartmentFromCompany(payload.event);
		}
	}

	/**
	 * Закрываем контекстное меню компании по клику вне
	 */
	@HostListener('document:click')
	onDocumentClick(): void {
		if (this.isCompanyMenuOpen()) {
			this.isCompanyMenuOpen.set(false);
		}
	}

	/** ID переносимой сущности для формы переноса по типу узла (доступ к levelType через индекс) */
	getMoveFormIdByType(type: 'account' | 'contractor' | 'address' | 'contact'): number | null {
		const props = this.panelProps();
		if (!props?.id) return null;
		const levelType = props['levelType'];
		return levelType === type ? (props.id as number) : null;
	}

	/** Подпись переносимой сущности для формы переноса (из данных узла дерева) */
	getMoveFormEntityLabel(): string | undefined {
		const label = this.panelProps()?.['label'];
		return typeof label === 'string' ? label : undefined;
	}

	onMoveContractorFormClosed(): void {
		// Закрываем форму переноса контрагента - очищаем layoutState
		this.layoutState.set(null);
	}
}
