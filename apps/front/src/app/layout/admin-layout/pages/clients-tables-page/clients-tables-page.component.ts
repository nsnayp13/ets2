import { AsyncPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	effect,
	inject,
	OnInit,
	signal,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { DatePicker } from 'primeng/datepicker';
import { Dialog } from 'primeng/dialog';
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { DxDataGridExtendedComponent } from '../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { ClientsMapComponent } from './clients-map/clients-map.component';
import {
	UniSelectLookupComponent,
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
} from '../../../../shared/components/uni-select-lookup';
import { environment } from '../../../../../environments/environment';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ClientPanelComponent } from '../../../../components/admin/client-panel/client-panel.component';
import { AccountLeadPanelComponent } from '../../../../components/admin/account-lead-panel/account-lead-panel.component';
import {
	TaskCreateFormComponent,
	type TaskCreateFormValue,
} from '../../../../components/admin/tasks/task-create-form/task-create-form.component';
import { Apollo } from 'apollo-angular';
import {
	GET_TASKS,
	GetTasksResponse,
	mapTaskToMyTasksRow,
} from '@app/pages/admin/tasks-page/tasks-page.graphql';
import { AuthStore } from '../../../stores/auth.store';
import { AdminUserStore } from '../../stores/user.store';
import { AdminDepartmentStore } from '../../stores/department.store';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { CatalogFacade } from '../../../../shared/facades/catalog.facade';
import { CatalogProductsStore } from '../../../../shared/signal-store/catalog-products.signal-store';
import { CatalogTreeComponent } from '../../../../shared/modules/catalog-tree/catalog-tree.component';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any; 

const REPORT_API_BASE = `${environment.apiUrl}/old-ets/report`;

function formatDateRange(dates: [Date, Date] | Date[] | null): string {
	if (!dates || dates.length === 0) return '';
	const f = (d: Date) =>
		`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	const start = dates[0];
	const end = dates.length >= 2 && dates[1] ? dates[1] : start;
	return `${f(start)} - ${f(end)}`;
}

/** Колонки таблицы клиентов. Один столбец ID (композитный: company_department_id ?? id, две ссылки: client/account). Ссылка по компании — в колонке «Компания». */
const CLIENT_COLUMNS: Any[] = [
	{ dataField: 'id', caption: 'ID', dataType: 'number', visible: true, sortOrder: 'desc', sortIndex: 1 },
	{ dataField: 'date_registration', caption: 'Дата регистрации', dataType: 'datetime' },
	{ dataField: 'date_accept', caption: 'Дата обработки', dataType: 'datetime', visible: false },
	{
		dataField: 'status_customer_id',
		caption: 'Статус регистрации',
		lookup: {
			dataSource: [
				{ id: 1, title: 'Отказ' },
				{ id: 2, title: 'Успех' },
				{ id: 3, title: 'Брак' },
				{ id: 4, title: 'Перенос' },
			],
			valueExpr: 'id',
			displayExpr: 'title',
		},
	},
	{ dataField: 'email', caption: 'Email' },
	{ dataField: 'company_name', caption: 'Компания' },
	{ dataField: 'department_id', caption: 'Подразделение' },
	{ dataField: 'user_id', caption: 'Менеджер' },
	{ dataField: 'department_user_title', caption: 'Отдел сотрудника' },
	{ dataField: 'department_ruk', caption: 'Рук отдела сотрудника' },
	{ dataField: 'company_status_name', caption: 'Статус подразделения компании' },
	{ dataField: 'type_ids', caption: 'Тип подразделения компании' },
	{ dataField: 'regions', caption: 'Регионы Компании' },
	{ dataField: 'cities', caption: 'Города' },
	{ dataField: 'dep_region', caption: 'Регион подразделения' },
	{ dataField: 'active', caption: 'Доступ на сайт', dataType: 'boolean' },
	{ dataField: 'max_query_count', caption: 'Пробои (разрешено)' },
	{ dataField: 'discount_type', caption: 'Тип наценки' },
	{ dataField: 'hits_count', caption: '(пробои кол-во)', dataType: 'number', cellCssClass: 'stat' },
	{ dataField: 'hits_price', caption: '(пробои сумма по лучш. предлож.)', dataType: 'number', format: 'currency', visible: false, cellCssClass: 'stat' },
	{ dataField: 'hits_uniq_count', caption: '(пробои уник кол-во)', dataType: 'number', cellCssClass: 'stat' },
	{ dataField: 'hits_uniq_price', caption: '(пробои уник сумма по лучш. предлож.)', dataType: 'number', format: 'currency', visible: false, cellCssClass: 'stat' },
	{ dataField: 'hits_nal_count', caption: '(пробои наличия кол-во)', visible: false, cellCssClass: 'stat' },
	{ dataField: 'hits_nal_price', caption: '(пробои наличия сумма по лучш. предлож.)', dataType: 'number', format: 'currency', visible: false, cellCssClass: 'stat' },
	{ dataField: 'hits_uniq_nal_price', caption: '(пробои уник наличия сумма по лучш. предлож.)', dataType: 'number', format: 'currency', cellCssClass: 'stat' },
	{ dataField: 'orders_sum', caption: '(заказы сумма)', dataType: 'number', format: 'currency', cellCssClass: 'stat' },
	{ dataField: 'order_uniq_nal_price', caption: '(заказы уник наличие)', dataType: 'number', format: 'currency', cellCssClass: 'stat' },
	{ dataField: 'converce', caption: '(конверсия)', dataType: 'number', cellCssClass: 'stat1' },
	{ dataField: 'hits_ordered_sum', caption: '(пробои привели к заказу сумма)', dataType: 'number', format: 'currency', visible: false, cellCssClass: 'stat' },
	{ dataField: 'basket', caption: 'Корзина кол-во позиций', dataType: 'number', cellCssClass: 'stat' },
	{ dataField: 'hits_mobile', caption: 'Приложения пробои', visible: false, cellCssClass: 'stat' },
	{ dataField: 'potential', caption: 'Потенциал', dataType: 'number', format: 'currency' },
	{ dataField: 'potential_approved_date', caption: 'Дата утверждения потенциала', dataType: 'datetime' },
	{ dataField: 'potential_rop_date', caption: 'Запрос потенциала РОП', dataType: 'datetime' },
	{ dataField: 'potential_no_rop_date', caption: 'Запрос потенциала менеджер', dataType: 'datetime' },
	{ dataField: 'last_task_date', caption: 'Д.задачи', dataType: 'datetime' },
	{ dataField: 'last_meeting_date', caption: 'Д.встречи', dataType: 'datetime' },
	{ dataField: 'haswirksam', caption: 'wirksam последние 3 месяца', dataType: 'boolean' },
	{ dataField: 'abc_string', caption: 'Класс' },
	{ dataField: 'search', caption: '(служебный столбец)', visible: false },
];

/** Саммари и группировка таблицы клиентов (по образцу jTable3) */
const CLIENT_SUMMARY_TOTAL_ITEMS: Any[] = [
	{ column: 'id', summaryType: 'count', displayFormat: 'кол-во - {0}' },
	{ column: 'hits_count', summaryType: 'sum', displayFormat: '{0}' },
	{ column: 'hits_price', summaryType: 'sum', displayFormat: '{0}', valueFormat: 'currency' },
	{ column: 'hits_uniq_count', summaryType: 'sum', displayFormat: '{0}' },
	{ column: 'hits_uniq_price', summaryType: 'sum', displayFormat: '{0}', valueFormat: 'currency' },
	{ column: 'orders_sum', summaryType: 'sum', displayFormat: '{0}', valueFormat: 'currency' },
	{ column: 'order_uniq_nal_price', summaryType: 'sum', displayFormat: '{0}', valueFormat: 'currency' },
	{ column: 'basket', summaryType: 'sum', displayFormat: '{0}' },
	{ column: 'hits_uniq_nal_price', summaryType: 'sum', displayFormat: '{0}', valueFormat: 'currency' },
];
const CLIENT_SUMMARY_GROUP_ITEMS: Any[] = [
	{ column: 'id', summaryType: 'count', displayFormat: 'cтрок - {0}' },
	{ column: 'hits_count', summaryType: 'sum', displayFormat: '{0}' },
];

/** Колонки таблиц «Открыть все задачи» (t1–t3: без класса). id скрыт, как в jForm3. */
const ALL_TASKS_COLUMNS: Any[] = [
	{ dataField: 'id', caption: 'ID', dataType: 'number', visible: false },
	{ dataField: 'title', caption: 'Задача' },
	{ dataField: 'user_id', caption: 'Менеджер' },
	{ dataField: 'owner_id', caption: 'Постановщик' },
	{ dataField: 'client', caption: 'Клиент' },
	{ dataField: 'company_name', caption: 'Компания' },
	{ dataField: 'date_create', caption: 'Дата постановки', dataType: 'datetime' },
	{ dataField: 'date_deadline', caption: 'Выполнить до', dataType: 'datetime' },
	{ dataField: 'out_of_date', caption: 'Просрочена', dataType: 'boolean' },
];
/** Колонки 4-й таблицы задач (с классом abc_string) */
const ALL_TASKS_COLUMNS_T4: Any[] = [
	...ALL_TASKS_COLUMNS.slice(0, 6),
	{ dataField: 'abc_string', caption: 'Класс' },
	...ALL_TASKS_COLUMNS.slice(6),
];

/** Колонки таблиц задач с лукапами по userStore (Менеджер, Постановщик). */
function applyTasksColumnsLookups(cols: Any[], users: { id: number; fullName: string }[]): Any[] {
	const out = cols.map(c => ({ ...c }));
	const setLookup = (dataField: string) => {
		const col = out.find(c => c.dataField === dataField);
		if (col && users.length > 0) {
			col.lookup = { dataSource: users, valueExpr: 'id', displayExpr: 'fullName' };
		}
	};
	setLookup('user_id');
	setLookup('owner_id');
	return out;
}

/** Колонки таблицы пробоев (client_hits) */
const HITS_COLUMNS: Any[] = [
	{ dataField: 'company_name', caption: 'Компания' },
	{
		dataField: 'type_hit',
		caption: 'Тип пробоя',
		lookup: {
			dataSource: [
				{ id: 1, title: 'Поисковая строка' },
				{ id: 2, title: 'Ссылка' },
				{ id: 5, title: 'Комплект/альтернатива' },
				{ id: 10, title: 'Корзина' },
				{ id: 12, title: 'QWEP' },
				{ id: 13, title: 'API' },
			],
			valueExpr: 'id',
			displayExpr: 'title',
		},
	},
	{ dataField: 'email', caption: 'Клиент' },
	{ dataField: 'id', caption: 'ID', dataType: 'number', visible: false },
	{ dataField: 'dc', caption: 'Дата пробоя', dataType: 'datetime' },
	{ dataField: 'catalog_name', caption: 'Вероятный каталог' },
	{ dataField: 'text', caption: 'Поисковой запрос' },
	{ dataField: 'oem', caption: 'Номер найденный' },
	{ dataField: 'code', caption: 'Бренд найденный' },
	{ dataField: 'oem_answer', caption: 'Номер первого предложения' },
	{ dataField: 'brand_answer', caption: 'Бренд первого предложения' },
	{ dataField: 'price', caption: 'Цена (самая быстрая по сроку)', dataType: 'number' },
	{ dataField: 'srok', caption: 'Срок', dataType: 'number' },
	{ dataField: 'exact', caption: 'Номер запроса = номер ответа', dataType: 'boolean' },
	{ dataField: 'in_basket', caption: 'В корзине' },
	{ dataField: 'ordered', caption: 'Заказано' },
	{ dataField: 'name', caption: 'Наименование' },
	{ dataField: 'count_ordered', caption: 'Заказано номеров', visible: false },
	{ dataField: 'mobile', caption: 'Приложение', visible: false },
	{ dataField: 'hit_belong_to', caption: 'Пробой сделал' },
];

/** Колонки детализации пробоя (client_hits_detail) */
const HITS_DETAIL_COLUMNS: Any[] = [
	{ dataField: 'id', caption: 'ID', visible: false },
	{ dataField: 'price_id', caption: 'id прайслиста' },
	{ dataField: 'brand', caption: 'Бренд' },
	{ dataField: 'oem', caption: 'Номер' },
	{ dataField: 'coef_calculated', caption: 'Коэф посчитанный', visible: false },
	{ dataField: 'coef_min_markup', caption: 'Ограничение мин наценки', visible: false },
	{ dataField: 'coef_partner', caption: 'Коэф подразделения', visible: false },
	{ dataField: 'price', caption: 'Цена', dataType: 'number', format: 'currency' },
	{ dataField: 'srok', caption: 'Срок' },
	{ dataField: 'rest', caption: 'Остаток' },
	{ dataField: 'in_order', caption: 'В заказе' },
];

/** Колонки заказов (client_orders) */
const ORDERS_COLUMNS: Any[] = [
	{ dataField: 'id', caption: 'ID' },
	{ dataField: 'create_date', caption: 'Дата заказа', dataType: 'datetime' },
	{ dataField: 'price_sum', caption: 'Сумма', dataType: 'number', format: 'currency' },
];

/** Колонки детализации заказа (client_order_detail) */
const ORDER_DETAIL_COLUMNS: Any[] = [
	{ dataField: 'id', caption: 'ID', visible: false },
	{ dataField: 'code', caption: 'Бренд' },
	{ dataField: 'oem', caption: 'Номер' },
	{ dataField: 'name', caption: 'Наименование предложения' },
	{ dataField: 'price_name', caption: 'Наименование прайслиста' },
	{ dataField: 'delivery_days', caption: 'Срок прайслиста' },
	{ dataField: 'price_oi', caption: 'Сумма', dataType: 'number', format: 'currency' },
	{ dataField: 'qty', caption: 'Кол-во шт' },
];

/** Колонки корзины (client_basket) */
const BASKET_COLUMNS: Any[] = [
	{ dataField: 'id', caption: 'ID' },
	{ dataField: 'dc', caption: 'Дата добавления в корзину', dataType: 'datetime' },
	{ dataField: 'code', caption: 'Бренд' },
	{ dataField: 'oem', caption: 'Номер' },
	{ dataField: 'name', caption: 'Наименование предложения' },
	{ dataField: 'price_name', caption: 'Наименование прайслиста' },
	{ dataField: 'delivery_days', caption: 'Срок прайслиста' },
	{ dataField: 'qty', caption: 'Кол-во шт' },
	{ dataField: 'price_b', caption: 'Цена за шт', dataType: 'number', format: 'currency' },
	{ dataField: 'basket_price', caption: 'Сумма', dataType: 'number', format: 'currency' },
];

@Component({
	selector: 'app-clients-tables-page',
	standalone: true,
	imports: [
		AsyncPipe,
		DatePicker,
		Dialog,
		FormsModule,
		Splitter,
		Tab,
		Tabs,
		TabList,
		TabPanels,
		TabPanel,
		DxDataGridExtendedComponent,
		UniSelectLookupComponent,
		ClientsMapComponent,
		TaskCreateFormComponent,
	],
	templateUrl: './clients-tables-page.component.html',
	styleUrl: './clients-tables-page.component.css',
	changeDetection: ChangeDetectionStrategy.Default,
})
export class ClientsTablesPageComponent implements OnInit {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;
	@ViewChild('companyIdTpl', { static: true }) companyIdTpl!: TemplateRef<Any>;
	@ViewChild('activeTpl', { static: true }) activeTpl!: TemplateRef<Any>;
	@ViewChild('potentialTpl', { static: true }) potentialTpl!: TemplateRef<Any>;
	@ViewChild('abcTpl', { static: true }) abcTpl!: TemplateRef<Any>;
	@ViewChild('taskTitleTpl', { static: true }) taskTitleTpl!: TemplateRef<Any>;
	@ViewChild('catalogNameTpl', { static: true }) catalogNameTpl!: TemplateRef<Any>;

	private cdr = inject(ChangeDetectorRef);
	private router = inject(Router);
	private http = inject(HttpClient);
	private apollo = inject(Apollo);
	private appRef = inject(ApplicationRef);
	private popupDynamicLayout = inject(PopupDynamicLayoutService);
	private authStore = inject(AuthStore);
	private userStore = inject(AdminUserStore);
	private departmentStore = inject(AdminDepartmentStore);
	private notificationToast = inject(NotificationToastService);
	private catalogFacade = inject(CatalogFacade);
	private catalogProducts = inject(CatalogProductsStore);

	/** hitId для открытого в попапе каталога (при клике по узлу дерева подгружаем продукты по этому hitId). */
	private currentCatalogHitId: number | null = null;

	/** Экземпляр грида клиентов — для обновления колонок при загрузке lookup-сторов */
	private clientDxInstance: Any = null;

	/** Режим выбора: false = одна строка (детали внизу), true = несколько строк (для выборки компаний / задач) */
	clientSelectionMultiple = false;

	/** Выбор для формы задачи: id = accountId, company_department_id = clientId, company_id = companyIds. */
	selectedKeysForTask = signal<{ companyIds: number[]; accountIds: number[]; clientIds: number[] }>({
		companyIds: [],
		accountIds: [],
		clientIds: [],
	});

	/** Период для таблицы клиентов (из dx-extended periodChange) */
	clientPeriod: [Date, Date] | null = null;
	/** Период для таблицы пробоев */
	hitPeriod: [Date, Date] | null = null;

	/** Выбранный ключ клиента (id или company_id) — от него зависят нижние таблицы */
	selectedClientKey: number | null = null;

	clientData$ = new BehaviorSubject<Any[]>([]);
	clientLoading = new BehaviorSubject<boolean>(false);

	hitData$ = new BehaviorSubject<Any[]>([]);
	hitDetailData$ = new BehaviorSubject<Any[]>([]);
	hitLoading = new BehaviorSubject<boolean>(false);
	hitDetailLoading = new BehaviorSubject<boolean>(false);

	orderData$ = new BehaviorSubject<Any[]>([]);
	orderDetailData$ = new BehaviorSubject<Any[]>([]);
	orderLoading = new BehaviorSubject<boolean>(false);
	orderDetailLoading = new BehaviorSubject<boolean>(false);

	basketData$ = new BehaviorSubject<Any[]>([]);
	basketLoading = new BehaviorSubject<boolean>(false);

	/** Модальное окно «Открыть все задачи» */
	allTasksDialogVisible = false;
	/** Период для 4 таблиц задач (диапазон дат, предустановлен при открытии) */
	allTasksPeriod: Date[] | null = null;
	/** Фильтр по менеджеру (исполнителю): фильтрует все 4 таблицы */
	allTasksFilterUserId: number | null = null;
	/** Конфиг и запросы для userLookup в диалоге задач */
	allTasksUserLookupConfig = createUserLookupConfig({ placeholder: 'Менеджер (все)', baseFilter:{roleIds:[34],active:true,isFake:false} });
	getUserQuery = createGetUserQuery();
	getUsersQuery = createGetUsersQuery();
	allTasksT1$ = new BehaviorSubject<Any[]>([]);
	allTasksT2$ = new BehaviorSubject<Any[]>([]);
	allTasksT3$ = new BehaviorSubject<Any[]>([]);
	allTasksT4$ = new BehaviorSubject<Any[]>([]);
	allTasksLoading$ = new BehaviorSubject<boolean>(false);

	/** Модальное окно «Мои задачи» — одна таблица (GQL tasks с filter userIds + closed: false) */ 
	myTasksDialogVisible = false;

	/** Модальное окно «Создать задачу» (форма создания задачи). */
	taskCreateDialogVisible = false;
	myTasksData$ = new BehaviorSubject<Any[]>([]);
	myTasksLoading$ = new BehaviorSubject<boolean>(false);

	/** Колонки клиентов с cellTpl для ссылок и раскраски (как в clients2) */
	get clientColumns(): Any[] {
		return this.getClientColumnsWithTpl();
	}
	/** Колонки таблиц задач t1–t3 с лукапами и cellTpl для открытия формы задачи */
	get allTasksColumns(): Any[] {
		return this.getTaskColumnsWithTpl(applyTasksColumnsLookups(ALL_TASKS_COLUMNS, this.userStore.users()));
	}
	/** Колонки таблицы задач t4 с лукапами, классом и cellTpl для открытия формы задачи */
	get allTasksColumnsT4(): Any[] {
		return this.getTaskColumnsWithTpl(applyTasksColumnsLookups(ALL_TASKS_COLUMNS_T4, this.userStore.users()));
	}
	/** Колонки таблицы пробоев с шаблоном для «Вероятный каталог» (открытие каталога в окне). */
	get hitsColumns(): Any[] {
		return this.getHitsColumnsWithTpl();
	}
	readonly hitsDetailColumns = HITS_DETAIL_COLUMNS;
	readonly ordersColumns = ORDERS_COLUMNS;
	readonly orderDetailColumns = ORDER_DETAIL_COLUMNS;
	readonly basketColumns = BASKET_COLUMNS;

	tabs = [
		{ value: '0', label: 'Пробои' },
		{ value: '1', label: 'Корзина' },
		{ value: '2', label: 'Заказы' },
		{ value: '3', label: 'Карта клиентов' },
	];

	/** Текущий активный таб правой панели (0–3). Карта рендерится только при значении '3'. */
	rightPanelActiveTab: string = '0';

	constructor() {
		// При загрузке user/department сторов обновляем колонки грида (lookup)
		effect(() => {
			this.userStore.users();
			this.departmentStore.departments();
			if (this.clientDxInstance) {
				this.clientDxInstance.option('columns', this.getClientColumnsWithTpl());
			}
		});
	}

	ngOnInit(): void {
		// Первая загрузка клиентов будет после periodChange от dx-extended (календарь)
	}

	/** Период по умолчанию для таблицы клиентов (сегодня), чтобы всегда передавать date в API и фильтровать hits. */
	private static getDefaultClientPeriod(): [Date, Date] {
		const d = new Date();
		const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
		const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
		return [start, end];
	}

	/** Опция selection для грида клиентов в зависимости от clientSelectionMultiple */
	private getClientGridSelectionOption(): Any {
		return this.clientSelectionMultiple
			? { mode: 'multiple', showCheckBoxesMode: 'always' }
			: { mode: 'single' };
	}

	/** Применить текущий режим выбора к гриду */
	private applyClientGridSelection(): void {
		if (this.clientDxInstance) {
			this.clientDxInstance.option('selection', this.getClientGridSelectionOption());
		}
	}

	/** Предустановленный период при открытии диалога задач (последние 7 дней). */
	private static getAllTasksDefaultPeriod(): [Date, Date] {
		const end = new Date();
		end.setHours(23, 59, 59, 999);
		const start = new Date(end);
		start.setDate(start.getDate() - 6);
		start.setHours(0, 0, 0, 0);
		return [start, end];
	}

	/** Открыть модальное окно «Все задачи» (4 таблицы: dealsB, dealsMy, dealsC, gettasksC). */
	openAllTasksDialog(): void {
		this.allTasksPeriod = ClientsTablesPageComponent.getAllTasksDefaultPeriod();
		this.allTasksDialogVisible = true;
		this.loadAllTasksData();
		this.cdr.markForCheck();
	}

	/** Закрыть модальное окно задач. */
	closeAllTasksDialog(): void {
		this.allTasksDialogVisible = false;
		this.cdr.markForCheck();
	}

	/** Открыть модальное окно «Мои задачи» (таблица из GQL tasks). */
	openMyTasksDialog(): void {
		this.myTasksDialogVisible = true;
		this.loadMyTasksData();
		this.cdr.markForCheck();
	}

	closeMyTasksDialog(): void {
		this.myTasksDialogVisible = false;
		this.cdr.markForCheck();
	}

	/** Заглушка: (onShow) у диалога «Мои задачи» удалён; метод оставлен для совместимости со скомпилированным шаблоном. */
	onMyTasksDialogShow(): void {}

	/** Смена периода в календаре диалога задач — перезагрузить данные. */
	onAllTasksPeriodChange(): void {
		this.loadAllTasksData();
		this.cdr.markForCheck();
	}

	/** Смена фильтра по менеджеру — перезагрузить все 4 таблицы. */
	onAllTasksFilterUserChange(): void {
		this.loadAllTasksData();
		this.cdr.markForCheck();
	}

	/** Формат периода для API: "YYYY-MM-DD - YYYY-MM-DD". При одной дате — тот же день. */
	private allTasksPeriodToDateStr(): string {
		const p = this.allTasksPeriod;
		if (!p || !Array.isArray(p) || p.length === 0 || !p[0]) return '';
		const f = (d: Date) =>
			`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
		const start = p[0];
		const end = p.length >= 2 && p[1] ? p[1] : start;
		return `${f(start)} - ${f(end)}`;
	}

	/** Период [start, end] для GQL: из allTasksPeriod или дефолт. Даты в начале и конце дня. */
	private getAllTasksPeriodForGql(): [string, string] {
		const p = this.allTasksPeriod;
		const [start, end] =
			p && Array.isArray(p) && p.length > 0 && p[0]
				? [p[0], p.length >= 2 && p[1] ? p[1] : p[0]]
				: ClientsTablesPageComponent.getAllTasksDefaultPeriod();
		const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
		const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999);
		return [startDay.toISOString(), endDay.toISOString()];
	}

	/** Один GQL-запрос по периоду и userId; разбиение на 4 таблицы на фронте (t1: открытые typeId=2, t2: открытые type=null, t3: закрытые typeId=2, t4: закрытые type=null). */
	loadAllTasksData(): void {
		const [periodFrom, periodTo] = this.getAllTasksPeriodForGql();
		const filter: { period: [string, string]; userIds?: number[] } = {
			period: [periodFrom, periodTo],
		};
		if (this.allTasksFilterUserId != null && this.allTasksFilterUserId > 0) {
			filter.userIds = [this.allTasksFilterUserId];
		}
		this.allTasksLoading$.next(true);
		this.apollo
			.query<GetTasksResponse>({
				query: GET_TASKS,
				variables: { filter },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const tasks = result.data?.tasks ?? [];
					const closed = (t: { dateClose?: string | null }) => t.dateClose != null && t.dateClose !== '';
					const typeId2 = (t: { typeId: number }) => t.typeId === 2;
					const typeNull = (t: { type?: string | null }) => t.type == null || t.type === '';
					const t1 = tasks.filter(t => !closed(t) && typeId2(t)).map(t => mapTaskToMyTasksRow(t));
					const t2 = tasks.filter(t => !closed(t) && typeNull(t)).map(t => ({ ...mapTaskToMyTasksRow(t), abc_string: '' }));
					const t3 = tasks.filter(t => closed(t) && typeId2(t)).map(t => mapTaskToMyTasksRow(t));
					const t4 = tasks.filter(t => closed(t) && typeNull(t)).map(t => ({ ...mapTaskToMyTasksRow(t), abc_string: '' }));
					this.allTasksT1$.next(t1);
					this.allTasksT2$.next(t2);
					this.allTasksT3$.next(t3);
					this.allTasksT4$.next(t4);
					this.allTasksLoading$.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.allTasksT1$.next([]);
					this.allTasksT2$.next([]);
					this.allTasksT3$.next([]);
					this.allTasksT4$.next([]);
					this.allTasksLoading$.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	/** Загрузить данные «Мои задачи» через GQL (tasks с filter userIds + closed: false). */
	loadMyTasksData(): void {
		const userId = this.authStore.profile()?.userId;
		if (userId == null || userId === undefined) {
			this.myTasksData$.next([]);
			this.myTasksLoading$.next(false);
			this.cdr.markForCheck();
			return;
		}
		this.myTasksLoading$.next(true);
		this.apollo
			.query<GetTasksResponse>({
				query: GET_TASKS,
				variables: {
					filter: { userIds: [userId], closed: false },
				},
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const tasks = result.data?.tasks ?? [];
					const rows = tasks.map(t => mapTaskToMyTasksRow(t));
					this.myTasksData$.next(rows);
					this.myTasksLoading$.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.myTasksData$.next([]);
					this.myTasksLoading$.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	/** Кнопка «Открыть / Скрыть выбор компаний» — только переключает режим (multiple ↔ single). */
	toggleCompaniesSelection(): void {
		this.clientSelectionMultiple = !this.clientSelectionMultiple;
		this.applyClientGridSelection();
		if (!this.clientSelectionMultiple) this.selectedKeysForTask.set({ companyIds: [], accountIds: [], clientIds: [] });
		this.cdr.markForCheck();
	}

	/** Открыть форму создания задачи (данные уже в selectedKeysForTask). */
	openTaskUrl(): void {
		const sel = this.selectedKeysForTask() ?? { companyIds: [], accountIds: [], clientIds: [] };
		const { companyIds = [], accountIds = [], clientIds = [] } = sel;
		if (companyIds.length === 0 && accountIds.length === 0 && clientIds.length === 0) return;
		this.taskCreateDialogVisible = true;
		this.cdr.markForCheck();
	}

	/** Формат числа потенциала для шаблона (вместо пайпа number) */
	formatPotential(value: number): string {
		return value == null ? '' : Number(value).toLocaleString();
	}

	closeTaskCreateDialog(): void {
		this.taskCreateDialogVisible = false;
		this.cdr.markForCheck();
	}

	onTaskCreateSubmit(_value: TaskCreateFormValue): void {
		this.closeTaskCreateDialog();
	}

	onTasksCreated(count: number): void {
		this.notificationToast.addToast(`Создано задач: ${count}`, 'ok');
	}

	onTaskCreateError(message: string): void {
		this.notificationToast.addToast(message, 'error');
	}

	onTaskCreateCancel(): void {
		this.closeTaskCreateDialog();
	}

	/** Открыть форму задачи по id в новом окне (/layout/admin/task/:id) */
	openTaskInForm(taskId: number | string): void {
		const url = this.router.serializeUrl(this.router.createUrlTree(['/layout/admin/task', String(taskId)]));
		window.open(url, '_blank', 'noopener,noreferrer');
	}

	/** Колонки таблиц задач с cellTpl для колонки «Задача» (открытие формы) */
	private getTaskColumnsWithTpl(cols: Any[]): Any[] {
		const out = cols.map(c => ({ ...c }));
		const col = out.find(c => c.dataField === 'title');
		if (col && this.taskTitleTpl) col.cellTpl = this.taskTitleTpl;
		return out;
	}

	/** Открыть каталог в контексте пробоя: передаём только hitId — на бэке дерево строится по getChainsByHitId (пробои клиента за день), продукты помечаются пробил/заказал. */
	openCatalogPopup(data: Any): void {
		if (!data) return;
		const hitId = data.id != null ? Number(data.id) : null;
		if (hitId == null || !Number.isFinite(hitId)) return;
		this.currentCatalogHitId = hitId;
		this.catalogFacade.loadTree({
			hitId,
			limit: 1000,
		});
		this.catalogProducts.load({ catalogLevelId: null });
		this.popupDynamicLayout.addPopup(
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
				activeId: null,
				menuOpenId: null,
				stateOptions: [],
				stateValue: null,
				nodeClickCallback: (nodeId: string | number | null) => {
					const id = typeof nodeId === 'string' ? Number(nodeId) : (nodeId as number | null);
					if (id != null && Number.isFinite(id))
						this.catalogProducts.loadFor(id, { hitId: this.currentCatalogHitId });
				},
				activeToggle: () => {},
				menuToggle: () => {},
				menuClose: () => {},
			},
		);
	}

	/** Открыть в окне: client — ClientPanel по company_department_id; account — AccountLeadPanel по id (лид); company — ClientPanel по company_id. */
	openClientDialog(data: Any, mode: 'company' | 'client' | 'account'): void {
		if (!data) return;
		const companyId = data.company_id ? Number(data.company_id) : undefined;
		const clientIdByDept = data.company_department_id != null ? Number(data.company_department_id) : undefined;
		const accountId = data.id != null ? Number(data.id) : undefined;
		const popupOptions = {
			hideOnOutsideClick: false,
			resizeEnabled: true,
			shading: false,
			width: '1000px',
			height: '90vh',
		};
		if (mode === 'account' && accountId != null) {
			this.popupDynamicLayout.addPopup(
				AccountLeadPanelComponent,
				popupOptions,
				{ leadId: accountId },
			);
			return;
		}
		let props: { companyId?: number; clientId?: number } = {};
		if (mode === 'company' && companyId) {
			props = { companyId };
		} else if (mode === 'client' && clientIdByDept != null) {
			props = { clientId: clientIdByDept };
		} else if (companyId) {
			props = { companyId };
		}
		this.popupDynamicLayout.addPopup(ClientPanelComponent, popupOptions, props);
	}

	/** Колонки с подставленными cellTpl и lookup по userStore/departmentStore */
	private getClientColumnsWithTpl(): Any[] {
		const cols = CLIENT_COLUMNS.map(c => ({ ...c }));
		const setTpl = (dataField: string, tpl: TemplateRef<Any> | undefined) => {
			const col = cols.find(c => c.dataField === dataField);
			if (col && tpl) col.cellTpl = tpl;
		};
		setTpl('id', this.idTpl);
		//setTpl('company_name', this.companyIdTpl);
		setTpl('active', this.activeTpl);
		setTpl('potential', this.potentialTpl);
		setTpl('abc_string', this.abcTpl);
		// Lookup по сторам (подразделение, менеджер, руководитель отдела)
		const departments = this.departmentStore.departments();
		const users = this.userStore.users();
		const setLookup = (dataField: string, dataSource: Any[], valueExpr: string, displayExpr: string) => {
			const col = cols.find(c => c.dataField === dataField);
			if (col && dataSource.length > 0) {
				col.lookup = { dataSource, valueExpr, displayExpr };
			}
		};
		setLookup('department_id', departments, 'id', 'title');
		setLookup('user_id', users, 'id', 'fullName');
		setLookup('department_ruk', users, 'id', 'fullName');
		return cols;
	}

	/** Колонки таблицы пробоев с cellTpl для «Вероятный каталог» (ссылка — открытие каталога в окне). */
	private getHitsColumnsWithTpl(): Any[] {
		const cols = HITS_COLUMNS.map(c => ({ ...c }));
		const col = cols.find(c => c.dataField === 'catalog_name');
		if (col && this.catalogNameTpl) col.cellTpl = this.catalogNameTpl;
		return cols;
	}

	onClientPeriodChange(period: [Date, Date] | null): void {
		this.clientPeriod = period;
		this.loadClientList();
	}

	/** Callback для кнопки «Обновить» в таблице клиентов — получает период из календаря грида */
	refreshClientList = (period: [Date, Date] | null): void => {
		this.loadClientList(period);
	};

	onHitPeriodChange(period: [Date, Date] | null): void {
		this.hitPeriod = period;
		this.loadHits();
	}

	/** Callback для кнопки «Обновить» в таблице пробоев — получает период из календаря грида */
	refreshHits = (period: [Date, Date] | null): void => {
		this.loadHits(period);
	};

	/** Загрузка списка клиентов. period — даты из календаря (если передан, сохраняем в clientPeriod). Период всегда передаём в API, чтобы hits фильтровались по датам. */
	private loadClientList(period?: [Date, Date] | null): void {
		if (period !== undefined) {
			this.clientPeriod = period;
		}
		const dates = this.clientPeriod ?? ClientsTablesPageComponent.getDefaultClientPeriod();
		const dateStr = formatDateRange(dates);
		this.clientLoading.next(true);
		const params: Record<string, string> = {};
		if (dateStr) params['date'] = dateStr;
		this.http
			.get<Any[]>(`${REPORT_API_BASE}/client-list2`, { params, withCredentials: true })
			.subscribe({
				next: data => {
					this.clientData$.next(Array.isArray(data) ? data : []);
					this.clientLoading.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.clientData$.next([]);
					this.clientLoading.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	/** Загрузка пробоев. period — даты из календаря (если передан, сохраняем в hitPeriod). При смене периода вызывается onHitPeriodChange → loadHits(). */
	private loadHits(period?: [Date, Date] | null): void {
		if (this.selectedClientKey == null) return;
		if (period !== undefined) {
			this.hitPeriod = period;
		}
		const dates = this.hitPeriod ?? this.clientPeriod ?? [new Date(), new Date()];
		const dateStr = formatDateRange(dates);
		this.hitLoading.next(true);
		this.http
			.get<Any[]>(`${REPORT_API_BASE}/client-hits`, {
				params: { key: String(this.selectedClientKey), date: dateStr || '' },
			})
			.subscribe({
				next: data => {
					this.hitData$.next(Array.isArray(data) ? data : []);
					this.hitLoading.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.hitData$.next([]);
					this.hitLoading.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	private loadHitDetail(hitId: number): void {
		this.hitDetailLoading.next(true);
		this.http
			.get<Any[]>(`${REPORT_API_BASE}/client-hits-detail`, {
				params: { key: String(hitId) },
			})
			.subscribe({
				next: data => {
					this.hitDetailData$.next(Array.isArray(data) ? data : []);
					this.hitDetailLoading.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.hitDetailData$.next([]);
					this.hitDetailLoading.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	private loadOrders(): void {
		if (this.selectedClientKey == null) return;
		this.orderLoading.next(true);
		this.http
			.get<Any[]>(`${REPORT_API_BASE}/client-orders`, {
				params: { key: String(this.selectedClientKey) },
			})
			.subscribe({
				next: data => {
					this.orderData$.next(Array.isArray(data) ? data : []);
					this.orderLoading.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.orderData$.next([]);
					this.orderLoading.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	private loadOrderDetail(orderId: number): void {
		this.orderDetailLoading.next(true);
		this.http
			.get<Any[]>(`${REPORT_API_BASE}/client-order-detail`, {
				params: { key: String(orderId) },
			})
			.subscribe({
				next: data => {
					this.orderDetailData$.next(Array.isArray(data) ? data : []);
					this.orderDetailLoading.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.orderDetailData$.next([]);
					this.orderDetailLoading.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	private loadBasket(): void {
		if (this.selectedClientKey == null) return;
		this.basketLoading.next(true);
		this.http
			.get<Any[]>(`${REPORT_API_BASE}/client-basket`, {
				params: { key: String(this.selectedClientKey) },
			})
			.subscribe({
				next: data => {
					this.basketData$.next(Array.isArray(data) ? data : []);
					this.basketLoading.next(false);
					this.cdr.markForCheck();
				},
				error: () => {
					this.basketData$.next([]);
					this.basketLoading.next(false);
					this.cdr.markForCheck();
				},
			});
	}

	onClientDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		this.clientDxInstance = dx;
		setTimeout(() => {
			dx.option({
				toolbar: { visible: true },
				columns: this.clientColumns,
				dataSource: this.clientData$.value,
				keyExpr: 'id',
				selection: this.getClientGridSelectionOption(),
				grouping: { autoExpandAll: false },
				groupPanel: { visible: true },
				summary: {
					totalItems: CLIENT_SUMMARY_TOTAL_ITEMS,
					groupItems: CLIENT_SUMMARY_GROUP_ITEMS,
				},
				customizeCell: (e: Any) => this.customizeClientCell(e),
				onCellPrepared: (cell: Any) => {
					if (cell.rowType === 'data' && cell.column?.cellTpl) {
						const container = cell.cellElement;
						container.innerHTML = '';

						const viewRef = cell.column.cellTpl.createEmbeddedView({
							$implicit: cell.data,
						});
						this.appRef.attachView(viewRef);
						viewRef.rootNodes.forEach((node: Any) => {
							container.appendChild(node);
						});
					}
				},
				onRowClick: (e: Any) => {
					const key = e.key;
					this.selectedClientKey = key;
					this.hitDetailData$.next([]);
					this.orderDetailData$.next([]);
					this.hitData$.next([]);
					this.orderData$.next([]);
					this.basketData$.next([]);
					if (key != null) {
						this.loadHits();
						this.loadOrders();
						this.loadBasket();
					}
					this.cdr.markForCheck();
				},
				onSelectionChanged: (e: Any) => {
					const rows: Any[] = e.selectedRowsData ?? [];
					const accountIds: number[] = [];
					const clientIds: number[] = [];
					for (const row of rows) {
						const deptId = row?.company_department_id;
						const idVal = row?.id ?? row?.customer_id;
						// По приоритету: либо clientId (company_department_id), либо accountId (id) — не оба и не company.
						if (deptId != null && deptId !== '') {
							const did = Number(deptId);
							if (!Number.isNaN(did)) clientIds.push(did);
						} else if (idVal != null && idVal !== '') {
							const aid = Number(idVal);
							if (!Number.isNaN(aid) && aid > 0) accountIds.push(aid);
						}
					}
					this.selectedKeysForTask.set({ companyIds: [], accountIds, clientIds });
				},
			});
			this.clientData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	/** Поля статистики — фон .stat; конверсия — .stat1 */
	private static readonly CLIENT_STAT_FIELDS = new Set([
		'hits_count', 'hits_price', 'hits_uniq_count', 'hits_uniq_price', 'hits_nal_count', 'hits_nal_price',
		'hits_uniq_nal_price', 'orders_sum', 'order_uniq_nal_price', 'hits_ordered_sum', 'basket', 'hits_mobile',
	]);

	/** Раскраска ячеек таблицы клиентов (как в index2.php); active/potential/abc через cellTpl */
	private customizeClientCell(e: Any): void {
		if (e.rowType !== 'data') return;
		const data = e.data;
		const field = e.dataField;
		if (e.column?.cellTpl) return; // ячейка рендерится через шаблон
		if (field === 'active') {
			e.cellElement.classList.add(data?.active === true ? 'cell-active-yes' : 'cell-active-no');
		} else if (field === 'potential' && data?.potential_locked) {
			e.cellElement.classList.add('cell-potential-locked');
		} else if (field === 'abc_string' && e.value) {
			const letter = String(e.value)[0];
			if (letter === 'A') e.cellElement.classList.add('cell-abc-a');
			else if (letter === 'B') e.cellElement.classList.add('cell-abc-b');
			else if (letter === 'C') e.cellElement.classList.add('cell-abc-c');
			else if (letter === 'D') e.cellElement.classList.add('cell-abc-d');
		} else if (ClientsTablesPageComponent.CLIENT_STAT_FIELDS.has(field)) {
			e.cellElement.classList.add('stat');
		} else if (field === 'converce') {
			e.cellElement.classList.add('stat1');
		}
	}

	onHitsDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => {
			dx.option({
				columns: this.hitsColumns,
				dataSource: this.hitData$.value,
				keyExpr: 'id',
				selection: { mode: 'single' },
				summary: { totalItems: [{ column: 'company_name', summaryType: 'count', displayFormat: 'кол-во - {0}' }] },
				onCellPrepared: (cell: Any) => {
					if (cell.rowType === 'data' && cell.column?.cellTpl) {
						const container = cell.cellElement;
						container.innerHTML = '';
						const viewRef = cell.column.cellTpl.createEmbeddedView({
							$implicit: cell.data,
						});
						this.appRef.attachView(viewRef);
						viewRef.rootNodes.forEach((node: Any) => {
							container.appendChild(node);
						});
					}
				},
				onRowPrepared: (e: Any) => {
					if (e.rowType === 'data' && e.data?.srok === 0) e.rowElement.classList.add('row_in_stock');
				},
				onRowClick: (e: Any) => {
					this.hitDetailData$.next([]);
					if (e?.key != null) this.loadHitDetail(Number(e.key));
					this.cdr.markForCheck();
				},
			});
			this.hitData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	onHitsDetailDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => {
			dx.option({
				columns: this.hitsDetailColumns,
				dataSource: this.hitDetailData$.value,
				keyExpr: 'id',
			});
			this.hitDetailData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	onOrdersDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => {
			dx.option({
				columns: this.ordersColumns,
				dataSource: this.orderData$.value,
				keyExpr: 'id',
				selection: { mode: 'single' },
				summary: {
					totalItems: [
						{ column: 'id', summaryType: 'count', displayFormat: 'кол-во - {0}' },
						{ column: 'price_sum', summaryType: 'sum', displayFormat: '{0}', valueFormat: 'currency' },
					],
				},
				onRowClick: (e: Any) => {
					this.orderDetailData$.next([]);
					if (e?.key != null) this.loadOrderDetail(Number(e.key));
					this.cdr.markForCheck();
				},
			});
			this.orderData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	onOrderDetailDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => {
			dx.option({
				columns: this.orderDetailColumns,
				dataSource: this.orderDetailData$.value,
				keyExpr: 'id',
			});
			this.orderDetailData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	onBasketDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => {
			dx.option({
				columns: this.basketColumns,
				dataSource: this.basketData$.value,
				keyExpr: 'id',
				summary: {
					totalItems: [
						{ column: 'id', summaryType: 'count', displayFormat: 'кол-во - {0}' },
						{ column: 'basket_price', summaryType: 'sum', displayFormat: '{0}', valueFormat: 'currency' },
					],
				},
			});
			this.basketData$.subscribe(data => dx.option('dataSource', data));
		}, 0);
	}

	/** Обработчики гридов модалки «Открыть все задачи»: summary «кол-во», раскраска «Просрочена», cellTpl для открытия формы задачи. */
	private bindAllTasksGrid(dx: Any, data$: BehaviorSubject<Any[]>, columns: Any[]): void {
		dx.option({
			columns,
			dataSource: data$.value,
			keyExpr: 'id',
			showColumnHeaders: false,
			summary: {
				totalItems: [{ column: 'title', summaryType: 'count', displayFormat: 'кол-во - {0}' }],
			},
			onCellPrepared: (cell: Any) => {
				if (cell.rowType !== 'data') return;
				if (cell.column?.cellTpl) {
					const container = cell.cellElement;
					container.innerHTML = '';
					const viewRef = cell.column.cellTpl.createEmbeddedView({
						$implicit: cell.data,
					});
					this.appRef.attachView(viewRef);
					viewRef.rootNodes.forEach((node: Any) => container.appendChild(node));
					return;
				}
				if (cell.column?.dataField === 'out_of_date') {
					const out = cell.data?.out_of_date;
					cell.cellElement.classList.add(out ? 'cell-out-of-date' : 'cell-on-plan');
					cell.cellElement.textContent = out ? 'Просрочена' : 'По плану';
				}
			},
		});
		data$.subscribe(data => dx.option('dataSource', data));
	}

	onAllTasksT1DgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => this.bindAllTasksGrid(dx, this.allTasksT1$, this.allTasksColumns), 0);
	}
	onAllTasksT2DgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => this.bindAllTasksGrid(dx, this.allTasksT2$, this.allTasksColumnsT4), 0);
	}
	onAllTasksT3DgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => this.bindAllTasksGrid(dx, this.allTasksT3$, this.allTasksColumns), 0);
	}
	onAllTasksT4DgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => this.bindAllTasksGrid(dx, this.allTasksT4$, this.allTasksColumnsT4), 0);
	}

	onMyTasksDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		setTimeout(() => this.bindAllTasksGrid(dx, this.myTasksData$, this.allTasksColumns), 0);
	}
}
