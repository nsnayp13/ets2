import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	computed,
	inject,
	OnInit,
	signal,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { AsyncPipe, NgIf } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { DxDataGridGqlComponent } from '../../../shared/components/dx-datagrid-gql/dx-data-grid-gql.component';
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { GET_HIT_OFFERS, GET_HITS, GET_ITEMS, UPDATE_CLIENT_POTENTIAL } from './client.graphql';
import { Period } from '@ets/types/ts';
import {
	ClientOutput,
	HitOutput,
	HitOfferOutput,
	ItemOutput,
} from '../../../../../../common/back-gql/graphql';
import { CatalogTreeComponent } from '../../../shared/modules/catalog-tree/catalog-tree.component';
import { CatalogFacade } from '../../../shared/facades/catalog.facade';
import { CatalogProductsStore } from '../../../shared/signal-store/catalog-products.signal-store';
import { LoggerService } from '../../../core/services/logger.service';
import type { TreeNode } from 'primeng/api';
import { getAccountSourceLabel } from '../../../shared/constants/account-source.constants';
import { ClientPanelComponent } from '../../../components/admin/client-panel/client-panel.component';
import { ClientCreateWizardComponent } from '../../../components/admin/client-panel/client-create-wizard/client-create-wizard.component';
import {
	CatalogLevelOutput,
	CatalogProductOutput,
} from '../../../../../../common/back-gql/graphql';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

@Component({
	selector: 'ets-client-layout',
	imports: [
		AsyncPipe,
		NgIf,
		TableModule,
		ButtonModule,
		InputTextModule,
		TooltipModule,
		RippleModule,
		ToggleSwitchModule,
		FormsModule,
		DxDataGridExtendedComponent,
		DxDataGridGqlComponent,
		Splitter,
		Tab,
		Tabs,
		TabList,
		TabPanels,
		TabPanel,
	],
	templateUrl: './client-layout.component.html',
	styleUrl: './client-layout.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ClientLayoutComponent implements OnInit {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;
	@ViewChild('catalogLevelNameTpl', { static: true }) catalogLevelNameTpl!: TemplateRef<Any>;
	@ViewChild('sourceIdTpl', { static: true }) sourceIdTpl!: TemplateRef<Any>;
	@ViewChild('dataGrid') dataGrid!: DxDataGridGqlComponent;

	/** Название источника по firstAccountSourceId для ячейки таблицы */
	getSourceLabel = getAccountSourceLabel;

	private readonly catalog = inject(CatalogFacade);
	private readonly logger = inject(LoggerService);

	/** Текущий список продуктов выбранного уровня каталога */
	public dataCatalog = computed<CatalogProductOutput[]>(() => this.catalogProducts.products());

	public catalogLevels = this.catalog.levels;
	public catalogLoading = this.catalog.loading;
	public catalogError = this.catalog.error;

	// Преобразование catalogLevels -> TreeNode[] для p-tree
	private buildTree(levels: CatalogLevelOutput[]): TreeNode[] {
		if (!Array.isArray(levels) || levels.length === 0) return [];
		const byParent = new Map<number | null, CatalogLevelOutput[]>();
		const idSet = new Set<number>(levels.map(l => l.id as number));
		for (const item of levels) {
			const pid = (item.parentId as number | null) ?? null;
			let list = byParent.get(pid);
			if (!list) {
				list = [];
				byParent.set(pid, list);
			}
			list.push(item);
		}
		const toNode = (item: CatalogLevelOutput): TreeNode => ({
			key: String(item.id),
			label: item.name ?? '',
			data: item,
			leaf: item.hasChild === false || !byParent.get(item.id)?.length,
			children: (byParent.get(item.id) ?? []).map(toNode),
		});
		// Корни: те, у кого parentId отсутствует или нет родителя в наборе id
		const roots = levels.filter(x => !x.parentId || !idSet.has(x.parentId as number));
		return roots.map(toNode);
	}

	public catalogTree = computed<TreeNode[]>(() => this.buildTree(this.catalogLevels() ?? []));

	// Данные клиентов
	public clientData$ = new BehaviorSubject<ClientOutput[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	// Колонки таблицы клиентов
	public columns: Any[] = [];

	// Данные пробоев
	public hitData$ = new BehaviorSubject<HitOutput[]>([]);
	public hitLoading = new BehaviorSubject<boolean>(false);

	// Данные hit-offer
	public hitOfferData$ = new BehaviorSubject<HitOfferOutput[]>([]);
	public hitOfferLoading = new BehaviorSubject<boolean>(false);

	// Данные items (корзина)
	public itemData$ = new BehaviorSubject<ItemOutput[]>([]);
	public itemLoading = new BehaviorSubject<boolean>(false);

	// Данные items (заказы)
	public orderItemData$ = new BehaviorSubject<ItemOutput[]>([]);
	public orderItemLoading = new BehaviorSubject<boolean>(false);

	// Выбранные клиенты
	public selectedClientIds: number[] = [];
	public selectedAccountIds: number[] = [];

	// Выбранные пробои
	public selectedHitIds: number[] = [];
	private currentHitId: number | null = null;

	// Выбранный период для hits
	public selectedHitPeriod: [Date, Date] | null = null;

	// Выбранный период для клиентов (для статистики)
	public selectedClientPeriod: [Date, Date] | null = null;

	// Метки периодов для табов
	public hitLabel = 'за период';
	public basketLabel = 'за все время';
	public orderLabel = 'за все время';

	// Табы (лейблы будут синхронизироваться методом updateTabLabels)
	public tabs = [
		{ route: '0', label: `Пробои (${this.hitLabel})`, icon: 'fa fa-bullseye' },
		{ route: '1', label: `Корзина (${this.basketLabel})`, icon: 'fa fa-shopping-cart' },
		{ route: '2', label: `Заказы  (${this.orderLabel})`, icon: 'fa fa-shopping-bag' },
	];

	public Period = Period;

	// Флаг для предотвращения множественных обновлений
	private updatingPotentials = new Set<number>();

	// Для CatalogTree
	private catalogFacade = inject(CatalogFacade);
	private catalogProducts = inject(CatalogProductsStore);
	public activeCardId = signal<number | null>(null);
	public menuOpenForId = signal<number | null>(null);

	private apollo = inject(Apollo);
	private popupDynamicLayoutService = inject(PopupDynamicLayoutService);
	private cdr = inject(ChangeDetectorRef);
	private app = inject(ApplicationRef);

	openProductPopup(productId: number) {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '900px',
				height: '800px',
			},
			{ id: productId, isEditMode: false },
		);
	}

	openCompanyFormPopup(companyId: number | null | undefined) {
		if (!companyId) {
			return;
		}
		this.popupDynamicLayoutService.addPopup(
			ClientPanelComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '1000px',
				height: '90vh',
			},
			{ companyId },
		);
	}

	/**
	 * Открывает форму для создания нового клиента
	 */
	addClientPopup() {
		this.popupDynamicLayoutService.addPopup(
			ClientCreateWizardComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '900px',
				height: '90vh',
			},
			{},
			() => this.refreshTable(),
		);
	}

	/**
	 * Конфигурация кнопки "Создать" для таблицы
	 */
	get createButtonConfig() {
		return {
			label: 'Добавить клиента',
			callback: () => this.addClientPopup(),
		};
	}

	private readonly catalogTreeLimit = 1000;
	private lastCatalogTreeLoadKey: string | null = null;

	openCatalogTreePopup(
		hitId: number,
		catalogLevelId?: number | null,
		productId?: number | null,
	): void {
		const parsedHitId = Number(hitId);
		const resolvedHitId = Number.isFinite(parsedHitId) ? parsedHitId : null;
		const catalogLevelIdNumber =
			catalogLevelId !== null && catalogLevelId !== undefined ? Number(catalogLevelId) : null;
		const resolvedCatalogLevelId =
			catalogLevelIdNumber !== null && Number.isFinite(catalogLevelIdNumber)
				? catalogLevelIdNumber
				: null;
		const resolvedProductId =
			productId !== null && productId !== undefined ? String(productId) : null;

		this.loadCatalogTree({
			hitId: resolvedHitId,
			productId: resolvedProductId,
			ids: resolvedCatalogLevelId ? [resolvedCatalogLevelId] : null,
		});

		// Сохраняем hitId для использования при загрузке продуктов
		this.currentHitId = resolvedHitId;

		if (resolvedCatalogLevelId !== null) {
			this.catalogProducts.loadFor(resolvedCatalogLevelId, { hitId: resolvedHitId });
		} else {
			this.logger.warn(
				'[ClientLayout] catalogLevelId отсутствует, пропускаем загрузку продуктов',
				{
					hitId: resolvedHitId,
				},
			);
			this.catalogProducts.load({ catalogLevelId: null });
		}

		this.popupDynamicLayoutService.addPopup(
			CatalogTreeComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '1200px',
				height: '800px',
			},
			{
				treeData: [],
				products: [],
				catalogLevels: [],
				panelSizes: [20, 20, 60],
				imageSrc: null,
				analogue: false,
				styleClass: '',
				treeStyleClass: '',
				catalogProductsStyleClass: '',
				panZoomStyleClass: '',
				activeId: this.activeCardId(),
				menuOpenId: this.menuOpenForId(),
				stateOptions: [],
				stateValue: null,
				nodeClick: (nodeId: string | number | null) => this.onCatalogNodeClick(nodeId),
				activeToggle: (id: number) => this.toggleActiveCard(id),
				menuToggle: (id: number) => this.toggleMenu(id),
				menuClose: () => this.closeMenu(),
			},
		);
	}

	onCatalogNodeClick(nodeId: string | number | null) {
		const numericId =
			typeof nodeId === 'string' ? Number(nodeId) : (nodeId as number | null | undefined);
		if (!Number.isFinite(numericId as number)) {
			return;
		}
		// Используем сохраненный hitId при загрузке продуктов
		this.catalogProducts.loadFor(numericId as number, { hitId: this.currentHitId });
	}

	private loadCatalogTree(params: {
		hitId?: number | null;
		productId?: string | null;
		ids?: number[] | null;
	}): void {
		const limit = this.catalogTreeLimit;
		const hitId = params.hitId ?? null;
		const productId =
			params.productId !== null &&
			params.productId !== undefined &&
			String(params.productId).trim() !== ''
				? String(params.productId)
				: null;
		const ids = params.ids ?? null;

		if (hitId === null && !productId && (!ids || ids.length === 0)) {
			this.logger.warn('[ClientLayout] loadCatalogTree: нет hitId, productId или ids');
			return;
		}

		const key = `${hitId ?? ''}|${productId ?? ''}|${ids?.join(',') ?? ''}|${limit}`;
		if (this.lastCatalogTreeLoadKey === key) {
			this.logger.info('[ClientLayout] loadCatalogTree: пропуск (данные уже загружены)', {
				key,
			});
			return;
		}
		this.lastCatalogTreeLoadKey = key;

		this.catalogFacade.loadTree({
			limit,
			hitId,
			productId,
		});
	}

	toggleActiveCard(id: number) {
		this.activeCardId.set(this.activeCardId() === id ? null : id);
	}

	toggleMenu(id: number) {
		this.menuOpenForId.set(this.menuOpenForId() === id ? null : id);
	}

	closeMenu() {
		this.menuOpenForId.set(null);
	}

	ngOnInit() {
		this.initColumns();
		this.updateTabLabels();
	}

	/**
	 * Инициализация колонок таблицы клиентов
	 */
	private initColumns(): void {
		this.columns = [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				cellTpl: this.idTpl,
				sortOrder: 'desc',
			},
			{
				caption: 'Потенциал',
				columns: [
					{
						caption: 'Текущий',
						dataType: 'number',
						dataField: 'potential',
					},
					{
						caption: 'Метка потенциала',
						dataType: 'string',
						dataField: 'pontentialLabel',
					},
				],
			},
			{
				caption: 'Компания',
				dataType: 'string',
				dataField: 'company.name',
				gql: 'company { id name }',
			},
			{
				caption: 'Отдел',
				dataType: 'string',
				dataField: 'department.title',
				gql: 'department { id title }',
			},
			{
				caption: 'Ответственный',
				dataType: 'string',
				dataField: 'responsible.shortName',
			},
			{
				caption: 'Дата создания аккаунта',
				dataType: 'datetime',
				dataField: 'accountFirstDateCreate',
				visible: false,
			},
			{
				caption: 'source_id',
				dataType: 'string',
				dataField: 'firstAccountSourceId',
				cellTpl: this.sourceIdTpl,
			},
			{
				caption: 'Дата последней встречи',
				dataType: 'datetime',
				dataField: 'meetingLastDateCreate',
				visible: false,
			},
			{
				caption: 'Аккаунт включен',
				dataType: 'boolean',
				dataField: 'isHasAccountEnabled',
			},
			{
				caption: 'Статистика',
				visible: false,
				gql: {
					nameField: 'clientStatDay',
					nameRaw: 'filter',
					valueRaw: '$filter',
					typeRaw: 'ClientStatFilterInput!',
					usePeriod: true,
				},
				columns: [
					{
						caption: 'Сумма пробоев уник нал',
						dataType: 'number',
						dataField: 'clientStatDay.hitsUniqNalPrice',
						format: '#,###',
						visible: true,
					},
					{
						caption: 'Кол пробоев',
						dataType: 'number',
						dataField: 'clientStatDay.hitsCount',
						format: '#,###',
						visible: true,
					},
					{
						caption: 'Продажи',
						dataType: 'number',
						dataField: 'clientStatDay.saleSum',
						format: '#,###',
						visible: true,
					},
				],
			},
			{
				caption: 'Статистика за ИЮНЬ',
				visible: false,
				gql: {
					nameField: 'june: clientStatDay',
					nameRaw: 'filter',
					valueRaw: '$filterJune',
					typeRaw: 'ClientStatFilterInput!',
					defaultValue: {
						period: [new Date('2026-01-01'), new Date('2025-02-20')],
					},
					usePeriod: false,
				},
				columns: [
					{
						caption: 'Сумма пробоев уник нал',
						dataType: 'number',
						dataField: 'june.hitsUniqNalPrice',
						format: '#,###',
						visible: true,
					},
					{
						caption: 'Продажи',
						dataType: 'number',
						dataField: 'june.saleSum',
						format: '#,###',
						visible: true,
					},
				],
			},
			{
				caption: 'Wirksam',
				visible: false,
				dataField: 'wirksam[0].sum',
				gql: {
					nameField: 'wirksam: summary',
					nameRaw: 'filter',
					valueRaw: '$wirksamFilter',
					typeRaw: 'RealizationSummaryFilterInputClientCtx',
					defaultValue: {
						period: [new Date('2025-06-01'), new Date('2025-06-30')],
					},
					usePeriod: false,
				},
			},
		];
	}

	// Загрузка данных пробоев
	private loadHitData(): Promise<void> {
		// Если нет выбранных клиентов или периода, очищаем данные
		if (this.selectedClientIds.length === 0 || !this.selectedHitPeriod) {
			this.hitData$.next([]);
			this.hitLoading.next(false);
			return Promise.resolve();
		}

		this.hitLoading.next(true);

		return this.apollo
			.query<{ hits: HitOutput[] }>({
				query: GET_HITS,
				variables: {
					filter: {
						clientIds: this.selectedClientIds,
						period: this.selectedHitPeriod,
					},
				},
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				const data = result?.data?.hits || [];
				this.hitData$.next(data);

				this.hitLoading.next(false);
				this.cdr.markForCheck();
			})
			.catch(_error => {
				this.hitLoading.next(false);
			});
	}

	// Загрузка данных hit-offer
	private loadHitOfferData(): Promise<void> {
		// Если нет выбранных пробоев, очищаем данные
		if (this.selectedHitIds.length === 0) {
			this.hitOfferData$.next([]);
			this.hitOfferLoading.next(false);
			return Promise.resolve();
		}

		this.hitOfferLoading.next(true);

		return this.apollo
			.query<{ hitOffers: HitOfferOutput[] }>({
				query: GET_HIT_OFFERS,
				variables: {
					filter: {
						hitIds: this.selectedHitIds,
					},
				},
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				const data = result?.data?.hitOffers || [];
				this.hitOfferData$.next(data);

				this.hitOfferLoading.next(false);
				this.cdr.markForCheck();
			})
			.catch(_error => {
				this.hitOfferLoading.next(false);
			});
	}

	// Загрузка данных items (корзина)
	private loadItemData(): Promise<void> {
		// Если нет выбранных клиентов, очищаем данные
		if (this.selectedClientIds.length === 0) {
			this.itemData$.next([]);
			this.itemLoading.next(false);
			return Promise.resolve();
		}

		this.itemLoading.next(true);

		return this.apollo
			.query<{ items: ItemOutput[] }>({
				query: GET_ITEMS,
				variables: {
					filter: {
						clientIds: this.selectedClientIds,
						isInOrder: false, // Только элементы корзины (не в заказе)
					},
				},
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				const data = result?.data?.items || [];
				this.itemData$.next(data);

				this.itemLoading.next(false);
				this.cdr.markForCheck();
			})
			.catch(_error => {
				this.itemLoading.next(false);
			});
	}

	// Загрузка данных items (заказы)
	private loadOrderItemData(): Promise<void> {
		// Если нет выбранных клиентов, очищаем данные
		if (this.selectedClientIds.length === 0) {
			this.orderItemData$.next([]);
			this.orderItemLoading.next(false);
			return Promise.resolve();
		}

		this.orderItemLoading.next(true);

		return this.apollo
			.query<{ items: ItemOutput[] }>({
				query: GET_ITEMS,
				variables: {
					filter: {
						clientIds: this.selectedClientIds,
						isInOrder: true, // Только элементы заказов (в заказе)
					},
				},
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				const data = result?.data?.items || [];
				this.orderItemData$.next(data);

				this.orderItemLoading.next(false);
				this.cdr.markForCheck();
			})
			.catch(_error => {
				this.orderItemLoading.next(false);
			});
	}

	// Обработка выбора клиентов
	onClientSelectionChange(selectedRows: ClientOutput[]): void {
		this.selectedClientIds = selectedRows.map(client => client.id);
		this.loadHitData();
		this.loadItemData();
		this.loadOrderItemData();
	}

	// Обработка выбора пробоев
	onHitSelectionChange(selectedRows: HitOutput[]): void {
		this.selectedHitIds = selectedRows.map(hit => hit.id);
		this.loadHitOfferData();
	}

	// Обработка изменения периода для hits
	onHitPeriodChange(period: [Date, Date] | null): void {
		this.selectedHitPeriod = period;
		this.loadHitData();
	}

	// Подписки на лейблы периодов из дочерних таблиц
	onHitLabel(label: string): void {
		this.hitLabel = label || 'за период';
		this.updateTabLabels();
	}

	onItemLabel(label: string): void {
		this.basketLabel = label || 'за все время';
		this.updateTabLabels();
	}

	onOrderLabel(label: string): void {
		this.orderLabel = label || 'за все время';
		this.updateTabLabels();
	}

	private updateTabLabels(): void {
		this.tabs[0].label = `Пробои (${this.hitLabel})`;
		this.tabs[1].label = `Корзина (${this.basketLabel})`;
		this.tabs[2].label = `Заказы  (${this.orderLabel})`;
		this.cdr.markForCheck();
	}

	// Обработка изменения периода для клиентов
	onClientPeriodChange(period: [Date, Date] | null): void {
		this.selectedClientPeriod = period;
		// Период обрабатывается компонентом dx-gql автоматически
	}

	// Проверка - обновляется ли потенциал клиента
	isUpdating(clientId: number): boolean {
		return this.updatingPotentials.has(clientId);
	}

	// Обновление потенциала через backend
	async onPotentialChange(clientId: number, newPotential: number | null): Promise<void> {
		// Защита от повторных вызовов для одного и того же клиента
		if (this.updatingPotentials.has(clientId)) {
			return;
		}

		// Найдём текущего клиента
		const currentItem = this.clientData$.value.find(item => item.id === clientId);
		const currentPotential = currentItem?.potential;

		// Если потенциал не изменился, игнорируем
		if (currentPotential === newPotential) {
			return;
		}

		// Помечаем что обновляем этого клиента
		this.updatingPotentials.add(clientId);

		try {
			await this.apollo
				.mutate({
					mutation: UPDATE_CLIENT_POTENTIAL,
					variables: {
						id: clientId,
						potential: newPotential,
					},
				})
				.toPromise();

			// Перезагружаем данные ПОСЛЕ успешного обновления
			this.refreshTable();
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (_error) {
			// console.error('Ошибка обновления потенциала:', error);
			// При ошибке тоже перезагружаем, чтобы вернуть правильное состояние
			this.refreshTable();
		} finally {
			// Снимаем блокировку
			this.updatingPotentials.delete(clientId);
		}
	}

	/**
	 * Обработчик события dgInstance от ets-dx-data-grid-gql
	 * Настраивает дополнительные опции таблицы (summary, selection)
	 */
	dgInstance(event: Any) {
		setTimeout(() => {
			const dxInstance = event.detail.component;

			// Настраиваем дополнительные опции таблицы
			dxInstance.option({
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							displayFormat: '{0}',
							valueFormat: '#,###',
						},
					],
				},
				selection: {
					mode: 'multiple',
					showCheckBoxesMode: 'always',
				},
				onSelectionChanged: (e: Any) => {
					const selectedRows = e.component.getSelectedRowsData();
					this.onClientSelectionChange(selectedRows);
				},
				sorting: {
					mode: 'multiple',
				},
			});
		}, 0);
	}

	/**
	 * Обработчик данных от ets-dx-data-grid-gql
	 */
	onDataChange(data: ClientOutput[]): void {
		this.clientData$.next(data);
	}

	/**
	 * Обработчик состояния загрузки от ets-dx-data-grid-gql
	 */
	onLoadingChange(loading: boolean): void {
		this.loading.next(loading);
	}

	/**
	 * Обновляет данные таблицы после сохранения формы
	 */
	private refreshTable(): void {
		if (this.dataGrid) {
			// Вызываем метод refresh компонента для перезагрузки данных через GraphQL
			this.dataGrid.refresh();
		}
	}

	hitDgInstance(event: Any) {
		setTimeout(() => {
			event.detail.component.option({
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							displayFormat: '{0}',
							valueFormat: '#,###',
						},
					],
				},
				columns: [
					{
						caption: 'ID',
						dataType: 'number',
						dataField: 'id',
					},
					{
						caption: 'Текст',
						dataType: 'string',
						dataField: 'text',
					},
					{
						caption: 'Дата создания',
						dataType: 'datetime',
						dataField: 'dateCreate',
					},
					{
						caption: 'Тип',
						dataType: 'number',
						dataField: 'type',
					},
					{
						caption: 'В наличии',
						dataType: 'string',
						dataField: 'inStock',
					},
					{
						caption: 'Количество лучшего предложения',
						dataType: 'number',
						dataField: 'qtyBestOffer',
					},
					{
						caption: 'Цена лучшего предложения',
						dataType: 'string',
						dataField: 'priceBestOffer',
					},
					{
						caption: 'Продукт',
						dataType: 'string',
						dataField: 'product.name',
					},
					{
						caption: 'Аккаунт',
						dataType: 'string',
						dataField: 'account.email',
					},
					{
						caption: 'Пользователь',
						dataType: 'string',
						dataField: 'user.shortName',
					},
					{
						caption: 'Уровень каталога',
						dataType: 'string',
						dataField: 'catalogLevel.name',
						cellTpl: this.catalogLevelNameTpl,
					},
					{
						caption: 'В корзине',
						dataType: 'boolean',
						dataField: 'isInBasket',
					},
					{
						caption: 'В заказе',
						dataType: 'boolean',
						dataField: 'isInOrder',
					},
				],

				dataSource: this.hitData$.value,

				onSelectionChanged: (e: Any) => {
					const selectedRows = e.component.getSelectedRowsData();
					this.onHitSelectionChange(selectedRows);
				},

				onCellPrepared: (cell: Any) => {
					if (cell.rowType === 'data' && cell.column?.cellTpl) {
						const container = cell.cellElement;
						container.innerHTML = '';

						// Создаём embedded view из нужного template
						const viewRef = cell.column?.cellTpl.createEmbeddedView({
							$implicit: cell.data, // данные передаём как let-data
						});

						// Присоединяем к change detection
						this.app.attachView(viewRef);

						// Вставляем DOM элементы в контейнер
						viewRef.rootNodes.forEach((node: Any) => {
							container.appendChild(node);
						});
					}
				},
			});

			this.hitData$.subscribe(data => {
				event.detail.component.option('dataSource', data);
			});
		}, 0);
	}

	hitOfferDgInstance(event: Any) {
		setTimeout(() => {
			event.detail.component.option({
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							displayFormat: '{0}',
							valueFormat: '#,###',
						},
					],
				},
				columns: [
					{
						caption: 'ID',
						dataType: 'number',
						dataField: 'id',
					},
					{
						caption: 'Цена',
						dataType: 'number',
						dataField: 'price',
						format: '#,###.##',
					},
					{
						caption: 'Срок',
						dataType: 'number',
						dataField: 'srok',
					},
					{
						caption: 'Остаток',
						dataType: 'number',
						dataField: 'rest',
					},
					{
						caption: 'Hit ID',
						dataType: 'number',
						dataField: 'hitId',
					},
					{
						caption: 'Offer ID',
						dataType: 'number',
						dataField: 'offerId',
					},

					{
						caption: 'Продукт',
						dataType: 'string',
						dataField: 'offer.product.name',
					},
					{
						caption: 'Прайслист',
						dataType: 'string',
						dataField: 'offer.priceList.name',
					},
				],

				dataSource: this.hitOfferData$.value,
			});

			this.hitOfferData$.subscribe(data => {
				event.detail.component.option('dataSource', data);
			});
		}, 0);
	}

	itemDgInstance(event: Any) {
		setTimeout(() => {
			event.detail.component.option({
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							displayFormat: '{0}',
							valueFormat: '#,###',
						},
					],
				},
				columns: [
					{
						caption: 'ID',
						dataType: 'number',
						dataField: 'id',
					},
					{
						caption: 'Дата создания',
						dataType: 'datetime',
						dataField: 'dateCreate',
					},
					{
						caption: 'Количество',
						dataType: 'number',
						dataField: 'qty',
						format: '#,###.##',
					},
					{
						caption: 'Цена',
						dataType: 'number',
						dataField: 'price',
						format: '#,###.##',
					},
					{
						caption: 'Авиа',
						dataType: 'boolean',
						dataField: 'avia',
					},
					{
						caption: 'Статус ID',
						dataType: 'number',
						dataField: 'statusId',
					},
					{
						caption: 'Аккаунт',
						dataType: 'string',
						dataField: 'account.email',
					},
					{
						caption: 'Hit ID',
						dataType: 'number',
						dataField: 'hitId',
					},
					{
						caption: 'Hit текст',
						dataType: 'string',
						dataField: 'hit.text',
					},
					{
						caption: 'Продукт',
						dataType: 'string',
						dataField: 'offer.product.name',
					},
					{
						caption: 'OEM',
						dataType: 'string',
						dataField: 'offer.product.oem',
					},
					{
						caption: 'Бренд',
						dataType: 'string',
						dataField: 'offer.product.brand.name',
					},
					{
						caption: 'Прайслист',
						dataType: 'string',
						dataField: 'offer.priceList.name',
					},
					{
						caption: 'Остаток',
						dataType: 'number',
						dataField: 'offer.rest',
					},
					{
						caption: 'Цена предложения',
						dataType: 'number',
						dataField: 'offer.price',
						format: '#,###.##',
					},
				],

				dataSource: this.itemData$.value,
			});

			this.itemData$.subscribe(data => {
				event.detail.component.option('dataSource', data);
			});
		}, 0);
	}

	orderItemDgInstance(event: Any) {
		setTimeout(() => {
			event.detail.component.option({
				summary: {
					totalItems: [
						{
							column: 'id',
							summaryType: 'count',
							displayFormat: '{0}',
							valueFormat: '#,###',
						},
					],
				},
				grouping: {
					autoExpandAll: false,
				},
				sorting: {
					mode: 'multiple',
				},
				columns: [
					{
						caption: 'ID',
						dataType: 'number',
						dataField: 'id',
					},
					{
						caption: 'Order ID',
						dataType: 'number',
						dataField: 'orderId',
						groupIndex: 0,
						sortOrder: 'desc',
					},
					{
						caption: 'Дата создания',
						dataType: 'datetime',
						dataField: 'dateCreate',
					},
					{
						caption: 'Количество',
						dataType: 'number',
						dataField: 'qty',
						format: '#,###.##',
					},
					{
						caption: 'Цена',
						dataType: 'number',
						dataField: 'price',
						format: '#,###.##',
					},
					{
						caption: 'Авиа',
						dataType: 'boolean',
						dataField: 'avia',
					},
					{
						caption: 'Статус ID',
						dataType: 'number',
						dataField: 'statusId',
					},
					{
						caption: 'Аккаунт',
						dataType: 'string',
						dataField: 'account.email',
					},
					{
						caption: 'Hit ID',
						dataType: 'number',
						dataField: 'hitId',
					},
					{
						caption: 'Hit текст',
						dataType: 'string',
						dataField: 'hit.text',
					},
					{
						caption: 'Продукт',
						dataType: 'string',
						dataField: 'offer.product.name',
					},
					{
						caption: 'OEM',
						dataType: 'string',
						dataField: 'offer.product.oem',
					},
					{
						caption: 'Бренд',
						dataType: 'string',
						dataField: 'offer.product.brand.name',
					},
					{
						caption: 'Прайслист',
						dataType: 'string',
						dataField: 'offer.priceList.name',
					},
					{
						caption: 'Остаток',
						dataType: 'number',
						dataField: 'offer.rest',
					},
					{
						caption: 'Цена предложения',
						dataType: 'number',
						dataField: 'offer.price',
						format: '#,###.##',
					},
				],

				dataSource: this.orderItemData$.value,
			});

			this.orderItemData$.subscribe(data => {
				event.detail.component.option('dataSource', data);
			});
		}, 0);
	}
}

