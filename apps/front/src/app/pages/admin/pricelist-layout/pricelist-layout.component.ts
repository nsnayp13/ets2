import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	OnInit,
	TemplateRef,
	ViewChild,
	inject,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { AsyncPipe } from '@angular/common';
import { Apollo, gql } from 'apollo-angular';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { DxDataGridGqlComponent } from '../../../shared/components/dx-datagrid-gql/dx-data-grid-gql.component';
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { PriceListOutput } from '../../../../../../common/back-gql/graphql';
import { PriceDownloadsListPageComponent } from '../price-downloads-list-page/price-downloads-list-page.component';
import { PricelistOffersGridComponent } from '../../../shared/components/pricelist-offers-grid/pricelist-offers-grid.component';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// GraphQL мутация для обновления статуса
const UPDATE_PRICELIST_STATUS = gql`
	mutation UpdatePricelistStatus($id: Int!, $status: String!) {
		updatePricelist(input: { id: $id, status: $status }) {
			id
			status
		}
	}
`;

@Component({
	selector: 'ets-pricelist-layout',
	imports: [
		AsyncPipe,
		TableModule,
		ButtonModule,
		InputTextModule,
		TooltipModule,
		RippleModule,
		ToggleSwitchModule,
		FormsModule,
		DxDataGridGqlComponent,
		Splitter,
		Tab,
		Tabs,
		TabList,
		TabPanels,
		TabPanel,
		PriceDownloadsListPageComponent,
		PricelistOffersGridComponent,
	],
	templateUrl: './pricelist-layout.component.html',
	styleUrl: './pricelist-layout.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class PricelistLayoutComponent implements OnInit {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;
	@ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<Any>;
	@ViewChild('dataGrid') dataGrid!: DxDataGridGqlComponent;

	// Данные прайс-листов
	public pricelistData$ = new BehaviorSubject<PriceListOutput[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	/** Выбранный в верхней таблице прайслист (для фильтра нижней таблицы). */
	selectedPricelistId: number | null = null;

	/** Активный таб нижней панели: только его компонент в DOM и делает запрос при выборе строки. */
	activeTab = '0';

	onActiveTabChange(value: string | number | undefined): void {
		this.activeTab = value != null ? String(value) : '0';
	}

	// Колонки таблицы прайс-листов
	public columns: Any[] = [];

	// Флаг для предотвращения множественных обновлений
	private updatingStatuses = new Set<number>();

	private apollo = inject(Apollo);
	private popupDynamicLayoutService = inject(PopupDynamicLayoutService);
	private cdr = inject(ChangeDetectorRef);
	private app = inject(ApplicationRef);

	addPopup() {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '500px',
				height: '600px',
			},
			{ id: 290 },
		);
	}

	/**
	 * Открывает форму для создания нового прайс-листа
	 */
	createNewPricelist() {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '900px',
				height: '800px',
			},
			{ id: 0, isEditMode: true },
			() => {
				// Обновляем таблицу после закрытия формы
				this.refreshTable();
			},
		);
	}

	/**
	 * Конфигурация кнопки "Создать" для таблицы
	 */
	get createButtonConfig() {
		return {
			label: 'Создать прайс',
			callback: () => this.createNewPricelist(),
		};
	}

	openProductPopup(productId: number) {
		this.popupDynamicLayoutService.addPopup(
			ProductPriceFormComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '1000px',
				height: '800px',
			},
			{ id: productId, isEditMode: false },
		);
	}

	ngOnInit() {
		this.initColumns();
	}

	/**
	 * Инициализация колонок таблицы прайс-листов
	 */
	private initColumns(): void {
		this.columns = [
			{
				caption: 'ID',
				dataType: 'number',
				dataField: 'id',
				cellTpl: this.idTpl,
				sortOrder: 'desc',
				visible: true,
			},
			{
				caption: 'Название',
				dataType: 'string',
				dataField: 'name',
				visible: true,
			},
			{
				caption: 'Дата создания',
				dataType: 'datetime',
				dataField: 'dateCreate',
				visible: true,
			},
			{
				caption: 'Показывать на сайте',
				dataType: 'string',
				dataField: 'status',
				cellTpl: this.statusTpl,
				visible: true,
			},
			{
				caption: 'Валюта',
				dataType: 'string',
				dataField: 'currencyId',
				visible: true,
			},
			{
				caption: 'Дней доставки',
				dataType: 'number',
				dataField: 'deliveryDays',
				visible: true,
			},
			{
				caption: 'Коэффициент',
				dataType: 'number',
				dataField: 'coef',
				format: '#,##0.00',
				visible: true,
			},
			{
				caption: 'Код 1С',
				dataType: 'string',
				dataField: 'priceCode1c',
				visible: true,
			},
			{
				caption: 'Дней обновления',
				dataType: 'number',
				dataField: 'updateDays',
				visible: true,
			},
			{
				caption: 'Доверенный',
				dataType: 'boolean',
				dataField: 'trusted',
				visible: true,
			},
			{
				caption: 'Вероятность доставки',
				dataType: 'number',
				dataField: 'deliveryProb',
				visible: true,
			},
			{
				caption: 'ID вероятности доставки',
				dataType: 'number',
				dataField: 'deliveryProbId',
				visible: true,
			},
			{
				caption: 'Минимальная сумма',
				dataType: 'string',
				dataField: 'minSum',
				visible: true,
			},
			{
				caption: 'Формулы автозагрузки',
				dataType: 'string',
				dataField: 'autoLoadingFormulas',
				visible: true,
			},
			{
				caption: 'Email автозагрузки',
				dataType: 'string',
				dataField: 'autoLoadingEmail',
				visible: true,
			},
			{
				caption: 'Автозагрузка включена',
				dataType: 'boolean',
				dataField: 'autoLoadingEnabled',
				visible: true,
			},
			{
				caption: 'ID 1С',
				dataType: 'string',
				dataField: 'onecId',
				visible: true,
			},
			{
				caption: 'Отдел',
				dataType: 'string',
				dataField: 'department.title',
				visible: true,
			},
			{
				caption: 'Тип прайслиста',
				dataType: 'string',
				dataField: 'type.name',
				visible: true,
			},
			{
				caption: 'Контрагент',
				dataType: 'string',
				dataField: 'contractor',
				gql: 'contractor {\n\t\tid\n\t\ttitle\n\t\tinn\n\t}',
				calculateDisplayValue: (data: Any) => {
					if (!data.contractor) {
						return null;
					}
					const parts: string[] = [];
					if (data.contractor.title) {
						parts.push(data.contractor.title);
					}
					if (data.contractor.inn) {
						parts.push(`ИНН: ${data.contractor.inn}`);
					}
					return parts.length > 0 ? parts.join(', ') : null;
				},
				visible: true,
			},
			{
				caption: 'Дата последней загрузки',
				dataType: 'datetime',
				dataField: 'lastUpload.dateCreate',
				visible: false,
			},
			{
				caption: 'Статус загрузки',
				dataType: 'string',
				dataField: 'lastUpload.status',
				visible: false,
			},
			{
				caption: 'Количество предложений',
				dataType: 'number',
				dataField: 'offersCount',
				format: '#,###',
				visible: false,
			},
			{
				caption: 'Сумма заказов',
				dataType: 'number',
				dataField: 'orderSum',
				format: 'currency',
				visible: false,
			},
		];
	}

	// Проверка - обновляется ли статус прайс-листа
	isUpdating(pricelistId: number): boolean {
		return this.updatingStatuses.has(pricelistId);
	}

	// Обновление статуса через backend
	async onStatusChange(pricelistId: number, newStatus: boolean): Promise<void> {
		// Защита от повторных вызовов для одного и того же прайс-листа
		if (this.updatingStatuses.has(pricelistId)) {
			return;
		}

		// Найдём текущий прайс-лист
		const currentItem = this.pricelistData$.value.find(item => item.id === pricelistId);
		const currentStatusBoolean = this.getStatusBoolean(currentItem?.status || '');

		// Если статус не изменился, игнорируем
		if (currentStatusBoolean === newStatus) {
			return;
		}

		// Помечаем что обновляем этот прайс-лист
		this.updatingStatuses.add(pricelistId);

		// Конвертируем boolean в строку статуса
		// Используем 'Wk' вместо 'WK' для соответствия формату в базе данных
		const statusString = newStatus ? 'Wk' : 'CH';

		try {
			await this.apollo
				.mutate({
					mutation: UPDATE_PRICELIST_STATUS,
					variables: {
						id: pricelistId,
						status: statusString,
					},
				})
				.toPromise();

			// Перезагружаем данные ПОСЛЕ успешного обновления
			this.refreshTable();
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (_error) {
			// console.error('Ошибка обновления статуса:', error);
			// При ошибке тоже перезагружаем, чтобы вернуть правильное состояние
			this.refreshTable();
		} finally {
			// Снимаем блокировку
			this.updatingStatuses.delete(pricelistId);
		}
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

	// Получить boolean статус из строки
	getStatusBoolean(status: string): boolean {
		return status?.toUpperCase() === 'WK';
	}

	// private createDynamicComponent() {
	// 	this.popupContent.clear();
	//
	// 	const componentRef = this.popupContent.createComponent(factory);
	//
	// 	// Передача данных в динамический компонент
	// 	// if (this.componentData) {
	// 	// 	Object.assign(this.componentRef.instance, this.componentData);
	// 	// }
	//
	// 	componentRef.changeDetectorRef.detectChanges();
	// }

	getStatusClass(status: string): string {
		const upperStatus = status?.toUpperCase();
		switch (upperStatus) {
			case 'WK':
			case 'NW': // Новый статус также считаем активным
				return 'bg-green-100 text-green-800';
			case 'CH':
			default:
				return 'bg-red-100 text-red-800';
		}
	}

	getStatusText(status: string): string {
		const upperStatus = status?.toUpperCase();
		switch (upperStatus) {
			case 'WK':
				return 'Включен';
			case 'NW':
				return 'Новый';
			case 'CH':
				return 'Выключен';
			default:
				return 'Выключен';
		}
	}

	// Методы для footer summary
	getTotalIds(data: PriceListOutput[]): string {
		if (!data || data.length === 0) return '0';

		const ids = data.map(item => item.id).sort((a, b) => a - b);
		const minId = Math.min(...ids);
		const maxId = Math.max(...ids);

		if (minId === maxId) {
			return minId.toString();
		}

		return `${minId}-${maxId}`;
	}

	getCurrentTime(): string {
		return new Date().toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
		});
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
				selection: { mode: 'single' },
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
				sorting: {
					mode: 'multiple',
				},
			});

			// При выборе строки — обновляем фильтр нижней таблицы (журнал импорта)
			dxInstance.on('selectionChanged', (e: Any) => {
				const rows = e.component.getSelectedRowsData();
				const row = rows?.[0];
				this.selectedPricelistId =
					row != null && typeof row.id === 'number' ? row.id : null;
				this.cdr.markForCheck();
			});
		}, 0);
	}

	/**
	 * Обработчик данных от ets-dx-data-grid-gql
	 */
	onDataChange(data: PriceListOutput[]): void {
		this.pricelistData$.next(data);
	}

	/**
	 * Обработчик состояния загрузки от ets-dx-data-grid-gql
	 */
	onLoadingChange(loading: boolean): void {
		this.loading.next(loading);
	}
}
