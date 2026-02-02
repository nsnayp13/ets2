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
import {
	TreeAdminComponent,
	TreeNodeClickEvent,
	ClientTreeNode,
} from '../tree-company/tree-company.component';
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
import { PrimeTemplate, TreeNode } from 'primeng/api';
import { AccountFormComponent } from './account-form/account-form.component';
import { ClientFormComponent } from './client-form/client-form.component';
import { ContactFormComponent } from './contact-form/contact-form.component';
import { ContractorFormComponent } from './contractor-form/contractor-form.component';
import { AddressFormComponent } from './address-form/address-form.component';
import { ScrollPanel } from 'primeng/scrollpanel';
import { SelectModule } from 'primeng/select';
import { ClientMeetsComponent } from './tabs/meets/client-meets/client-meets.component';
import { Apollo, gql } from 'apollo-angular';
import { GET_CLIENT, GetClientResponse } from './client-form/client-form.graphql';
import { map } from 'rxjs';
import { LevelPricesComponent } from './tabs/level_prices/level_prices.component';
import { LoggerService } from '../../../core/services/logger.service';
import { SalesSummaryWidgetComponent } from './sales-summary-widget/sales-summary-widget.component';
import { CallDurationWidgetComponent } from './call-duration-widget/call-duration-widget.component';
import { CallLastDateWidgetComponent } from './call-last-date-widget/call-last-date-widget.component';
import { ClientHistoryComponent } from './tabs/client-history/client-history.component';
import { ClientAnalysWidgetComponent } from './client-analys-widget/client-analys-widget.component';
import { BonusProgramComponent } from './tabs/bonus-program/bonus-program.component';
import { ClientRatingComponent } from './tabs/rating/client-rating/client-rating.component';
import {
	GET_CLIENT_WITH_COMPANY,
	GET_COMPANY_WITH_DEPARTMENTS,
	MOVE_CONTRACTOR_TO_CLIENT,
	GetClientWithCompanyResponse,
	GetCompanyWithDepartmentsResponse,
	MoveContractorToClientResponse,
	MoveContractorToClientVariables,
} from './graphql/move-contractor.graphql';
import { GET_COMPANY_BY_ID } from './graphql/company.graphql';
import { DepartmentOutput } from '@common/back-gql/graphql';

export type TreeNodeType =
	| 'account'
	| 'client'
	| 'address'
	| 'contact'
	| 'contractor'
	| 'company'
	| 'level';

/** Единый тип экрана: панель + таб (один вариант на всё). UPPER_SNAKE_CASE по принятому стилю. */
export enum PANEL_COMPONENT_NAME {
	TAB_ACCOUNT_INFO = 'tabAccountInfo',
	TAB_ACCOUNT_PRICES = 'tabAccountPrices',
	TAB_CLIENT_INFO = 'tabClientInfo',
	TAB_CLIENT_MEETS = 'tabClientMeets',
	TAB_CLIENT_HISTORY = 'tabClientHistory',
	TAB_CLIENT_BONUSES = 'tabClientBonuses',
	CONTACT_FORM = 'contactForm',
	CONTRACTOR_FORM = 'contractorForm',
	ADDRESS_FORM = 'addressForm',
}

/** Параметры открытого компонента: какой экран показать */
export interface ComponentParams {
	name: PANEL_COMPONENT_NAME;
	/** Опционально: данные сущности из дерева (client, account и т.д.) */
	data?: Record<string, unknown>;
}

export interface TreeNodeData {
	id: number;
	levelType: TreeNodeType;
	/** Задаётся при клике: какой компонент открыть и активный таб */
	componentParams?: ComponentParams;
	clientId?: number;
	[key: string]: unknown;
}

/** Стандартный экран для каждого типа узла (при клике подставляется в selectedNodeData) */
const DEFAULT_COMPONENT_PARAMS: Record<
	'account' | 'client' | 'contact' | 'contractor' | 'address',
	ComponentParams
> = {
	account: { name: PANEL_COMPONENT_NAME.TAB_ACCOUNT_INFO },
	client: { name: PANEL_COMPONENT_NAME.TAB_CLIENT_INFO },
	contact: { name: PANEL_COMPONENT_NAME.CONTACT_FORM },
	contractor: { name: PANEL_COMPONENT_NAME.CONTRACTOR_FORM },
	address: { name: PANEL_COMPONENT_NAME.ADDRESS_FORM },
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
		PrimeTemplate,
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
		CallDurationWidgetComponent,
		CallLastDateWidgetComponent,
		ClientHistoryComponent,
		ClientAnalysWidgetComponent,
		TooltipModule,
		ButtonModule,
		BonusProgramComponent,
		ClientRatingComponent,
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

	/** Для шаблона: сравнение по экрану без опечаток */
	readonly panelNames = PANEL_COMPONENT_NAME;

	/** Текущий экран (панель + таб), задаётся при клике по узлу и при смене таба */
	panelName = computed<PANEL_COMPONENT_NAME | null>(
		() => this.selectedNodeData()?.componentParams?.name ?? null,
	);

	/** Показывать блок табов аккаунта (Информация / Уровень цен) */
	isAccountPanel = computed(
		() =>
			this.panelName() === PANEL_COMPONENT_NAME.TAB_ACCOUNT_INFO ||
			this.panelName() === PANEL_COMPONENT_NAME.TAB_ACCOUNT_PRICES,
	);

	/** Показывать блок табов клиента (Информация / Встречи / История / Бонусы) */
	isClientPanel = computed(
		() =>
			this.panelName() === PANEL_COMPONENT_NAME.TAB_CLIENT_INFO ||
			this.panelName() === PANEL_COMPONENT_NAME.TAB_CLIENT_MEETS ||
			this.panelName() === PANEL_COMPONENT_NAME.TAB_CLIENT_HISTORY ||
			this.panelName() === PANEL_COMPONENT_NAME.TAB_CLIENT_BONUSES,
	);

	/** Есть ли у выбранного узла форма (есть componentParams.name) */
	hasFormType = computed(() => !!this.panelName());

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

	// Вычисляемые пропсы для форм (по текущему экрану)
	accountFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (!this.isAccountPanel()) return undefined;
		return this.createFormProps(this.selectedNodeData());
	});

	clientFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (!this.isClientPanel()) return undefined;
		return this.createFormProps(this.selectedNodeData());
	});

	contactFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (this.panelName() !== PANEL_COMPONENT_NAME.CONTACT_FORM) return undefined;
		return this.createFormProps(this.selectedNodeData());
	});

	contractorFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (this.panelName() !== PANEL_COMPONENT_NAME.CONTRACTOR_FORM) return undefined;
		return this.createFormProps(this.selectedNodeData());
	});

	addressFormProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		if (this.panelName() !== PANEL_COMPONENT_NAME.ADDRESS_FORM) return undefined;
		return this.createFormProps(this.selectedNodeData());
	});

	// Обратная совместимость (для других мест, где используется formProps)
	formProps = computed<{ id?: number; clientId?: number } | undefined>(() => {
		return this.createFormProps(this.selectedNodeData());
	});

	// Геттер для безопасного доступа к componentProps для sales-summary-widget
	salesSummaryProps = computed<{ id: number; clientId: number } | null>(() => {
		const props = this.clientFormProps();
		if (!props?.id) {
			return null;
		}
		return {
			id: props.id,
			clientId: props.id,
		};
	});

	// Проверки по экрану (для шаблона и виджетов)
	isAccountType = computed(() => this.isAccountPanel());
	isClientType = computed(() => this.isClientPanel());
	isContactType = computed(() => this.panelName() === PANEL_COMPONENT_NAME.CONTACT_FORM);
	isContractorType = computed(() => this.panelName() === PANEL_COMPONENT_NAME.CONTRACTOR_FORM);
	isAddressType = computed(() => this.panelName() === PANEL_COMPONENT_NAME.ADDRESS_FORM);

	@Input() componentProps!: { companyId?: number; clientId?: number };
	companyIdSignal = signal<number | null>(null);
	clientIdSignal = signal<number | null>(null);

	private readonly platformId = inject(PLATFORM_ID);
	readonly isBrowser = isPlatformBrowser(this.platformId);

	private readonly panelSizesInput = signal<number[]>([25, 75]);
	readonly panelSizesValue = computed(() => this.panelSizesInput());

	private readonly store = inject(CompanyStore);
	private readonly service = inject(CompanyService);
	private readonly apollo = inject(Apollo);

	// Редактирование названия компании
	isEditingCompanyName = signal<boolean>(false);
	editingCompanyNameValue = '';
	isSavingCompanyName = signal<boolean>(false);

	/**
	 * Проверяет валидность названия компании
	 * Минимум 3 символа без учета пробелов
	 */
	isCompanyNameValid = computed(() => {
		const trimmed = this.editingCompanyNameValue.trim();
		return trimmed.length >= 3;
	});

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
			// Формируем label: title + ИНН (если есть)
			let label = contractor.title ?? '';
			if (contractor.inn) {
				label += label ? ` (ИНН: ${contractor.inn})` : `ИНН: ${contractor.inn}`;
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

	// ====== Перенос контрагента в другую компанию ======
	moveContractorContext = signal<{ contractorId: number; label?: string } | null>(null);
	moveContractorLink = '';
	selectedTargetCompany = signal<{ id: number; name: string } | null>(null);
	selectedTargetDepartment = signal<number | null>(null);
	availableDepartments = signal<DepartmentOutput[]>([]);
	isLoadingCompany = signal<boolean>(false);
	isSavingMove = signal<boolean>(false);
	selectedTargetClientId = signal<number | null>(null);

	/**
	 * Парсит ссылку и извлекает clientId или companyId
	 */
	parseLinkInfo(link: string): { clientId: number | null; companyId: number | null } {
		if (!link || !link.trim()) {
			return { clientId: null, companyId: null };
		}

		let clientId: number | null = null;
		let companyId: number | null = null;

		try {
			const url = new URL(link);

			// Парсим clientId из пути /admin/client/{id}
			const pathMatch = url.pathname.match(/\/admin\/client\/(\d+)/i);
			if (pathMatch && pathMatch[1]) {
				const id = parseInt(pathMatch[1], 10);
				if (!isNaN(id)) {
					clientId = id;
				}
			}

			// Парсим companyId из query параметров
			const companyIdParam = url.searchParams.get('companyId');
			if (companyIdParam) {
				const id = parseInt(companyIdParam, 10);
				if (!isNaN(id)) {
					companyId = id;
				}
			}
		} catch {
			// Если не удалось распарсить как URL, пробуем найти в строке
			// Ищем clientId в пути
			const clientMatch = link.match(/\/admin\/client\/(\d+)/i);
			if (clientMatch && clientMatch[1]) {
				const id = parseInt(clientMatch[1], 10);
				if (!isNaN(id)) {
					clientId = id;
				}
			}

			// Ищем companyId в query или в строке
			const companyMatch = link.match(/companyId[=:](\d+)/i);
			if (companyMatch && companyMatch[1]) {
				const id = parseInt(companyMatch[1], 10);
				if (!isNaN(id)) {
					companyId = id;
				}
			}
		}

		return { clientId, companyId };
	}

	/**
	 * Загружает компанию и подразделения по ссылке
	 */
	async loadCompanyFromLink(): Promise<void> {
		const link = this.moveContractorLink?.trim();
		if (!link) {
			this.selectedTargetCompany.set(null);
			this.availableDepartments.set([]);
			this.selectedTargetDepartment.set(null);
			this.selectedTargetClientId.set(null);
			return;
		}

		const { clientId, companyId } = this.parseLinkInfo(link);

		// Если есть clientId, загружаем клиента и получаем companyId и departmentId
		if (clientId) {
			this.isLoadingCompany.set(true);

			try {
				const clientResult = await this.apollo
					.query<GetClientWithCompanyResponse>({
						query: GET_CLIENT_WITH_COMPANY,
						variables: { id: clientId },
						fetchPolicy: 'network-only',
					})
					.toPromise();

				if (clientResult?.data?.client) {
					const client = clientResult.data.client;
					const clientCompanyId = client.companyId;
					const clientDepartmentId = client.departmentId;

					// Сохраняем clientId
					this.selectedTargetClientId.set(client.id);

					// Загружаем компанию с подразделениями
					if (clientCompanyId) {
						const companyResult = await this.apollo
							.query<GetCompanyWithDepartmentsResponse>({
								query: GET_COMPANY_WITH_DEPARTMENTS,
								variables: { id: clientCompanyId },
								fetchPolicy: 'network-only',
							})
							.toPromise();

						if (companyResult?.data?.company) {
							const company = companyResult.data.company;
							this.selectedTargetCompany.set({
								id: company.id,
								name: company.name ?? '',
							});

							// Извлекаем уникальные подразделения из клиентов
							const departmentsMap = new Map<number, DepartmentOutput>();
							if (company.clients) {
								for (const c of company.clients) {
									if (c.department && c.department.id) {
										departmentsMap.set(c.department.id, {
											id: c.department.id,
											title: c.department.title ?? '',
										});
									}
								}
							}

							this.availableDepartments.set(Array.from(departmentsMap.values()));

							// Автоматически выбираем подразделение из клиента
							if (clientDepartmentId) {
								this.selectedTargetDepartment.set(clientDepartmentId);
							}
						}
					}
				} else {
					this.logger.warn('[ClientPanel] Client not found:', clientId);
					this.selectedTargetCompany.set(null);
					this.availableDepartments.set([]);
					this.selectedTargetDepartment.set(null);
					this.selectedTargetClientId.set(null);
				}
			} catch (error) {
				this.logger.error('[ClientPanel] Error loading client:', error);
				this.selectedTargetCompany.set(null);
				this.availableDepartments.set([]);
				this.selectedTargetDepartment.set(null);
				this.selectedTargetClientId.set(null);
			} finally {
				this.isLoadingCompany.set(false);
			}
			return;
		}

		// Если есть только companyId, загружаем компанию
		if (companyId) {
			this.isLoadingCompany.set(true);

			try {
				const result = await this.apollo
					.query<GetCompanyWithDepartmentsResponse>({
						query: GET_COMPANY_WITH_DEPARTMENTS,
						variables: { id: companyId },
						fetchPolicy: 'network-only',
					})
					.toPromise();

				if (result?.data?.company) {
					const company = result.data.company;
					this.selectedTargetCompany.set({
						id: company.id,
						name: company.name ?? '',
					});

					// Извлекаем уникальные подразделения из клиентов
					const departmentsMap = new Map<number, DepartmentOutput>();
					if (company.clients) {
						for (const client of company.clients) {
							if (client.department && client.department.id) {
								departmentsMap.set(client.department.id, {
									id: client.department.id,
									title: client.department.title ?? '',
								});
							}
						}
					}

					this.availableDepartments.set(Array.from(departmentsMap.values()));
				} else {
					this.selectedTargetCompany.set(null);
					this.availableDepartments.set([]);
				}
			} catch (error) {
				this.logger.error('[ClientPanel] Error loading company:', error);
				this.selectedTargetCompany.set(null);
				this.availableDepartments.set([]);
			} finally {
				this.isLoadingCompany.set(false);
			}
			return;
		}

		// Если ничего не найдено
		this.logger.warn('[ClientPanel] Could not parse clientId or companyId from link:', link);
		this.selectedTargetCompany.set(null);
		this.availableDepartments.set([]);
		this.selectedTargetDepartment.set(null);
		this.selectedTargetClientId.set(null);
	}

	/**
	 * Сохраняет перенос контрагента к клиенту
	 */
	async saveMoveContractor(): Promise<void> {
		const ctx = this.moveContractorContext();
		if (!ctx) {
			this.logger.warn('[ClientPanel] No move contractor context');
			return;
		}

		const clientId = this.selectedTargetClientId();
		if (!clientId) {
			this.logger.warn('[ClientPanel] Client ID is required for moving contractor');
			return;
		}

		const targetCompanyId = this.selectedTargetCompany()?.id;
		const currentCompanyId = this.companyIdSignal();

		this.logger.info('[ClientPanel] Starting contractor move:', {
			contractorId: ctx.contractorId,
			contractorLabel: ctx.label,
			fromCompanyId: currentCompanyId,
			toCompanyId: targetCompanyId,
			toClientId: clientId,
		});

		// Проверяем состояние стора ДО переноса
		const storeBefore = this.store.items();
		const contractorBefore = this.findContractorInStore(ctx.contractorId);
		this.logger.info('[ClientPanel] Store state BEFORE move:', {
			companiesCount: storeBefore.length,
			contractorLocation: contractorBefore,
		});

		this.isSavingMove.set(true);

		try {
			this.logger.info('[ClientPanel] Sending mutation:', {
				contractorId: ctx.contractorId,
				clientId,
			});

			const result = await this.apollo
				.mutate<MoveContractorToClientResponse, MoveContractorToClientVariables>({
					mutation: MOVE_CONTRACTOR_TO_CLIENT,
					variables: {
						contractorId: ctx.contractorId,
						clientId,
					},
					fetchPolicy: 'network-only',
					// Перезапрашиваем данные для обеих компаний после мутации
					refetchQueries: [
						// Запрос для целевой компании (куда перенесли)
						...(targetCompanyId
							? [
									{
										query: GET_COMPANY_BY_ID,
										variables: { id: targetCompanyId },
										fetchPolicy: 'network-only' as const,
									},
								]
							: []),
						// Запрос для текущей компании (откуда перенесли)
						...(currentCompanyId
							? [
									{
										query: GET_COMPANY_BY_ID,
										variables: { id: currentCompanyId },
										fetchPolicy: 'network-only' as const,
									},
								]
							: []),
					],
					// Ждем завершения перезапроса перед возвратом результата
					awaitRefetchQueries: true,
				})
				.toPromise();

			this.logger.info('[ClientPanel] Mutation response:', result?.data);

			if (result?.data?.moveContractorToClient) {
				// Успешно перенесено
				const moveResult = result.data.moveContractorToClient;
				this.logger.info(
					'[ClientPanel] Contractor moved successfully on backend:',
					moveResult,
				);

				// Закрываем форму
				this.moveContractorContext.set(null);
				this.moveContractorLink = '';
				this.selectedTargetCompany.set(null);
				this.selectedTargetDepartment.set(null);
				this.availableDepartments.set([]);
				this.selectedTargetClientId.set(null);

				// Данные уже обновлены через refetchQueries в мутации
				// Обновляем стор для текущей компании, если она открыта
				if (currentCompanyId) {
					this.logger.info('[ClientPanel] Refetching current company for store update:', {
						companyId: currentCompanyId,
					});
					await this.service.refetch();
					this.logger.info('[ClientPanel] Current company refetched and store updated');
				}

				// Проверяем состояние стора ПОСЛЕ обновления
				const storeAfter = this.store.items();
				const contractorAfter = this.findContractorInStore(ctx.contractorId);
				this.logger.info('[ClientPanel] Store state AFTER move:', {
					companiesCount: storeAfter.length,
					contractorLocation: contractorAfter,
				});

				// Если целевая компания открыта, переключаемся на неё
				if (targetCompanyId && this.componentProps?.companyId !== targetCompanyId) {
					this.logger.info(
						`[ClientPanel] Contractor moved to company ${targetCompanyId}. Consider switching to that company to see the result.`,
					);
				}
			} else {
				this.logger.warn('[ClientPanel] Mutation succeeded but no data returned');
			}
		} catch (error) {
			this.logger.error('[ClientPanel] Error moving contractor:', error);
		} finally {
			this.isSavingMove.set(false);
		}
	}

	/**
	 * Находит контрагента в сторе и возвращает информацию о его местоположении
	 */
	private findContractorInStore(contractorId: number): {
		companyId: number | null;
		clientId: number | null;
		found: boolean;
	} {
		const companies = this.store.items();
		for (const company of companies) {
			if (!company.clients) {
				continue;
			}
			for (const client of company.clients) {
				const contractors = client.contractors ?? [];
				const found = contractors.some(c => {
					const cId = typeof c.id === 'string' ? parseInt(c.id, 10) : c.id;
					return cId === contractorId;
				});
				if (found) {
					const companyId =
						typeof company.id === 'string' ? parseInt(company.id, 10) : company.id;
					const clientId =
						typeof client.id === 'string' ? parseInt(client.id, 10) : client.id;
					return {
						companyId,
						clientId,
						found: true,
					};
				}
			}
		}
		return {
			companyId: null,
			clientId: null,
			found: false,
		};
	}

	/**
	 * Обработчик изменения ссылки
	 */
	onMoveContractorLinkChange(): void {
		this.loadCompanyFromLink();
	}

	/**
	 * Обработчик выбора подразделения
	 */
	onDepartmentSelect(departmentId: number | null): void {
		this.selectedTargetDepartment.set(departmentId);

		// Если clientId уже установлен (из ссылки), не меняем его
		if (this.selectedTargetClientId() && departmentId) {
			// Проверяем, что выбранное подразделение соответствует текущему клиенту
			// Если нет, ищем другого клиента
			const company = this.selectedTargetCompany();
			if (!company) {
				this.selectedTargetClientId.set(null);
				return;
			}

			// Загружаем клиента с этим подразделением
			this.apollo
				.query<GetCompanyWithDepartmentsResponse>({
					query: GET_COMPANY_WITH_DEPARTMENTS,
					variables: { id: company.id },
					fetchPolicy: 'cache-first',
				})
				.subscribe({
					next: result => {
						if (result?.data?.company?.clients) {
							const client = result.data.company.clients.find(
								c => c.departmentId === departmentId,
							);
							if (client) {
								this.selectedTargetClientId.set(client.id);
							} else {
								// Если клиента с таким подразделением нет, сбрасываем clientId
								this.selectedTargetClientId.set(null);
							}
						}
					},
					error: error => {
						this.logger.error(
							'[ClientPanel] Error loading client for department:',
							error,
						);
						this.selectedTargetClientId.set(null);
					},
				});
		} else if (!departmentId) {
			this.selectedTargetClientId.set(null);
		} else {
			// Если clientId не установлен, ищем клиента с выбранным подразделением
			const company = this.selectedTargetCompany();
			if (!company) {
				this.selectedTargetClientId.set(null);
				return;
			}

			// Загружаем клиента с этим подразделением
			this.apollo
				.query<GetCompanyWithDepartmentsResponse>({
					query: GET_COMPANY_WITH_DEPARTMENTS,
					variables: { id: company.id },
					fetchPolicy: 'cache-first',
				})
				.subscribe({
					next: result => {
						if (result?.data?.company?.clients) {
							const client = result.data.company.clients.find(
								c => c.departmentId === departmentId,
							);
							if (client) {
								this.selectedTargetClientId.set(client.id);
							} else {
								this.selectedTargetClientId.set(null);
							}
						}
					},
					error: error => {
						this.logger.error(
							'[ClientPanel] Error loading client for department:',
							error,
						);
						this.selectedTargetClientId.set(null);
					},
				});
		}
	}

	onTreeMenuAction(event: { action: string; nodeData: TreeNodeData }): void {
		if (event.action === 'move-contractor') {
			const contractorId = event.nodeData.id;
			const contractorLabel =
				'title' in event.nodeData
					? (event.nodeData['title'] as string | undefined)
					: undefined;

			this.logger.info('[ClientPanel] Opening move contractor form:', {
				contractorId,
				contractorLabel,
				currentCompanyId: this.companyIdSignal(),
			});

			this.moveContractorContext.set({
				contractorId,
				label: contractorLabel,
			});
			// Сбрасываем состояние формы
			this.moveContractorLink = '';
			this.selectedTargetCompany.set(null);
			this.selectedTargetDepartment.set(null);
			this.availableDepartments.set([]);
			// Переключаемся на вкладку "Информация", чтобы форма была видна справа
			this.selectedTab.set('0');
			return;
		}

		if (event.action === 'copy-client-link') {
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
	}

	private buildAccountNodes(accounts: AccountOutput[]): TreeNode<TreeNodeData>[] {
		// Создаем копию массива и сортируем по email (без мутации исходного массива)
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
						key: `${clientKey}_level_before`,
						label: 'before',
						children: [],
						type: 'before',
						data: {
							id: 0,
							levelType: 'level' as TreeNodeType,
							...rest, // Передаем все данные клиента в узел before
						},
					},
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
					{
						key: `${clientKey}_level_after`,
						label: 'after',
						children: [],
						type: 'after',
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
		const treeData = this.treeData();
		for (const clientNode of treeData) {
			if (clientNode.data?.id === clientId && clientNode.data?.levelType === 'client') {
				this.selectedNodeData.set({
					id: clientId,
					levelType: 'client',
					componentParams: DEFAULT_COMPONENT_PARAMS.client,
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

	/** Переключает экран (смена таба или панели) */
	setPanelView(value: string | number | undefined): void {
		if (value === undefined) return;
		const name = String(value) as PANEL_COMPONENT_NAME;
		const prev = this.selectedNodeData();
		if (!prev?.componentParams) return;
		this.selectedNodeData.set({
			...prev,
			componentParams: { ...prev.componentParams, name },
		});
	}

	onTreeNodeClick(event: TreeNodeClickEvent) {
		const levelType = event.levelType;
		const defaultParams =
			levelType in DEFAULT_COMPONENT_PARAMS
				? DEFAULT_COMPONENT_PARAMS[levelType as keyof typeof DEFAULT_COMPONENT_PARAMS]
				: undefined;

		if (event.isCreate) {
			this.selectedNodeData.set({
				id: 0,
				levelType,
				clientId: event.clientId,
				componentParams: defaultParams,
			});
		} else {
			if (event.id !== undefined) {
				this.selectedNodeData.set({
					id: event.id,
					levelType,
					componentParams: defaultParams,
				});
			}
		}
	}

	@ViewChild('companyNameInput', { static: false }) companyNameInput?: {
		nativeElement: HTMLInputElement;
	};

	// Методы для редактирования названия компании
	startEditingCompanyName(): void {
		const comp = this.company();
		this.editingCompanyNameValue = comp?.name || '';
		this.isEditingCompanyName.set(true);
		// Автофокус на input после следующего тика
		setTimeout(() => {
			this.companyNameInput?.nativeElement.focus();
			this.companyNameInput?.nativeElement.select();
		}, 0);
	}

	cancelEditingCompanyName(): void {
		this.isEditingCompanyName.set(false);
		this.editingCompanyNameValue = '';
	}

	saveCompanyName(): void {
		const comp = this.company();
		if (!comp || !comp.id) {
			return;
		}

		// Проверяем валидность перед сохранением
		if (!this.isCompanyNameValid()) {
			return;
		}

		const newName = this.editingCompanyNameValue.trim();
		if (newName === comp.name) {
			this.cancelEditingCompanyName();
			return;
		}

		this.isSavingCompanyName.set(true);

		const PATCH_COMPANY = gql`
			mutation PatchCompany($input: CompanyPatchInput!) {
				patchCompany(input: $input) {
					id
					name
				}
			}
		`;

		this.apollo
			.mutate<{ patchCompany: CompanyOutput }>({
				mutation: PATCH_COMPANY,
				variables: {
					input: {
						id: comp.id,
						name: newName,
					},
				},
			})
			.subscribe({
				next: result => {
					if (result.data?.patchCompany) {
						// Обновляем данные в сторе через refetch
						this.service.refetch();
						this.isEditingCompanyName.set(false);
						this.editingCompanyNameValue = '';
					}
					this.isSavingCompanyName.set(false);
				},
				error: error => {
					this.logger.error('[ClientPanel] Error updating company name:', error);
					this.isSavingCompanyName.set(false);
				},
			});
	}
}
