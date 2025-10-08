import {
	AfterViewInit,
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	Inject,
	OnInit,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { AsyncPipe, NgIf } from '@angular/common';
import { gql, Apollo } from 'apollo-angular';
import { ApolloClient } from '@apollo/client/core';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { LazyLoadingScriptService } from '@shared/services/lazy-loading-scripts.service';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// GraphQL запрос для Hasura
const GET_PRODUCT_PRICES = gql`
	query MyQuery {
		prdt_price {
			id
			name
			partner {
				id
				title
			}
			price_code1c
			status
			update_days
			delivery_days
			multiplicity_sale_template_id
			currency_value
			currency_id
			type
		}
	}
`;

// GraphQL мутация для обновления статуса через backend (не Hasura)
const UPDATE_PRICELIST_STATUS = gql`
	mutation UpdatePricelistStatus($id: Int!, $status: String!) {
		updatePricelist(input: { id: $id, status: $status }) {
			id
			status
		}
	}
`;

// Интерфейс для данных из Hasura
interface ProductPrice {
	id: number;
	name: string;
	partner: {
		id: number;
		title: string;
	};
	price_code1c: string;
	status: string;
	update_days: number;
	delivery_days: number;
}

@Component({
	selector: 'ets-pricelist-layout',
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
	],
	templateUrl: './pricelist-layout.component.html',
	styleUrl: './pricelist-layout.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PricelistLayoutComponent implements OnInit, AfterViewInit {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;
	@ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<Any>;

	private hasuraClient: ApolloClient;
	private templateMap = new Map<string, TemplateRef<Any>>();

	// Данные из Hasura
	public hasuraData$ = new BehaviorSubject<ProductPrice[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	// Для поиска
	public globalFilterValue = '';

	// Флаг для предотвращения множественных обновлений
	private updatingStatuses = new Set<number>();

	constructor(
		@Inject('HASURA_APOLLO_CLIENT') hasuraClient: ApolloClient,
		private apollo: Apollo,
		private popupDynamicLayoutService: PopupDynamicLayoutService,
		private cdr: ChangeDetectorRef,
		private lazyLoadScriptService: LazyLoadingScriptService,
		private app: ApplicationRef,
	) {
		this.hasuraClient = hasuraClient;
	}
	ngAfterViewInit() {
		this.lazyLoadScriptService
			.loadScript('./assets/web-components/dev-extreme/browser/main.js')
			.subscribe();
		this.lazyLoadScriptService
			.loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
			.subscribe();

		// Создаём карту templates для быстрого доступа по имени
		// Используем setTimeout, чтобы templates успели инициализироваться
	}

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
			{ id: productId },
		);
	}

	ngOnInit() {
		this.loadHasuraData();
	}

	// Загрузка данных из Hasura
	private loadHasuraData(): Promise<void> {
		this.loading.next(true);

		return this.hasuraClient
			.query<{ prdt_price: ProductPrice[] }>({
				query: GET_PRODUCT_PRICES,
				fetchPolicy: 'network-only', // Всегда загружаем свежие данные
			})
			.then(result => {
				const data = result.data?.prdt_price || [];
				this.hasuraData$.next(data);
				this.loading.next(false);
				this.cdr.markForCheck();
			})
			.catch(_error => {
				this.loading.next(false);
			});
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
		const currentItem = this.hasuraData$.value.find(item => item.id === pricelistId);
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

			// Перезагружаем данные из Hasura ПОСЛЕ успешного обновления
			await this.loadHasuraData();
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (_error) {
			// console.error('Ошибка обновления статуса:', error);
			// При ошибке тоже перезагружаем, чтобы вернуть правильное состояние
			await this.loadHasuraData();
		} finally {
			// Снимаем блокировку
			this.updatingStatuses.delete(pricelistId);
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

	// Методы для работы с PrimeNG таблицей
	onGlobalFilter(event: Event): void {
		const target = event.target as HTMLInputElement;
		this.globalFilterValue = target.value;
		//console.log('Global filter value:', this.globalFilterValue);

		// Применяем фильтр к полю name
		//this.table.filter(this.globalFilterValue, 'name', 'contains');
		//this.table.filter(this.globalFilterValue, 'id', 'contains');

		// Также применяем фильтр к полю id (если это число)
	}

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
	getTotalIds(data: ProductPrice[]): string {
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

	dgInstance(event: Any) {
		//console.log(event);
		setTimeout(() => {
			event.detail.component.option({
				allowColumnResizing: true,
				selection: { mode: 'single' },
				height: '100%',
				showBorders: false,
				filterSyncEnabled: true,
				columnResizingMode: 'nextColumn',
				columnFixing: { enabled: true },
				export: { enabled: true },
				headerFilter: { visible: true, allowSearch: true },
				filterRow: { visible: true, applyFilter: 'auto' },
				groupPanel: { visible: true },
				grouping: { autoExpandAll: false },
				searchPanel: { visible: true, width: 240 },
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
						caption: 'id',
						datatype: 'number',
						dataField: 'id',
						cellTpl: this.idTpl,
					},
					{
						caption: 'name',
						datatype: 'string',
						dataField: 'name',
					},
					{
						caption: 'status',
						datatype: 'string',
						dataField: 'status',
						cellTpl: this.statusTpl,
					},
				],
				scrolling: { mode: 'virtual' },
				dataSource: this.hasuraData$.value,
				onCellPrepared: (cell: Any) => {
					if (cell.rowType === 'data' && cell.column?.cellTpl) {
						if (cell.column?.cellTpl) {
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
					}

					//console.log(cell);
				},
			});
		}, 100);

		// onCellPrepared: (cell: any) => {
		//   if (cell.rowType === 'group') {
		//     let filterData = {};
		//     cell.dataGroup = this.findItemsInGroup(cell.data, this.keyExpr);
		//
		//     if (cell?.summaryItems && cell.summaryItems.length > 0) {
		//       const foundSummaryGroup = this.summaryGroup.find(
		//         (group) =>
		//           group.column ===
		//           (cell.summaryItems[0]?.column ?? cell.summaryItems[0]?.name)
		//       );
		//
		//       if (foundSummaryGroup) {
		//         const foundTemplateIndex = this.cellTemplate
		//           .toArray()
		//           .findIndex((t) => t.name === cell.column.name);
		//         const foundTemplate =
		//           this.cellTemplate2.toArray()[foundTemplateIndex];
		//
		//         const keys = cell.key;
		//         const columns = this.table.instance.getVisibleColumns();
		//         const groupColumns = columns.filter(
		//           (column) => column.groupIndex >= 0
		//         );
		//         let filter = [];
		//         groupColumns.forEach((gc) => {
		//           typeof keys[gc.groupIndex] !== 'undefined' &&
		//           filter.push({
		//             dataField: gc.dataField,
		//             key: gc.lookup
		//               ? (gc.lookup as any).items.find(
		//                 (i) =>
		//                   i[(gc.lookup as any).displayExpr] ===
		//                   keys[gc.groupIndex]
		//               )[gc.lookup.valueExpr]
		//               : keys[gc.groupIndex],
		//           });
		//         });
		//         const notAllowGroup = filter.filter(
		//           (f) => !foundSummaryGroup.dataFields.includes(f.dataField)
		//         );
		//
		//         if (notAllowGroup.length == 0) {
		//           let filterGroupByField = null;
		//           if (foundSummaryGroup.filterField) {
		//             filterGroupByField = this.findItemsInGroup(
		//               cell.data,
		//               foundSummaryGroup.filterField as string
		//             );
		//           }
		//
		//           if (
		//             (this.filterValue && filterGroupByField) ||
		//             !this.filterValue
		//           ) {
		//             const filterValue = filter.map((f) => [
		//               f.dataField,
		//               '=',
		//               f.key,
		//             ]);
		//
		//             filter.map((i) => (filterData[i.dataField] = i.key));
		//             const element = cell.cellElement.children[0] as Element;
		//             const displayValue = element.textContent;
		//             let factory = this.resolver.resolveComponentFactory(
		//               SummaryGroupTemplateComponent
		//             );
		//             const ref = factory.create(this.injector, [], element);
		//
		//             ref.instance.data = {
		//               ...cell,
		//               ...{
		//                 displayValue,
		//                 filterValue,
		//                 filterData,
		//                 filterGroupByField,
		//                 data: filterGroupByField,
		//               },
		//             };
		//             cell.row.filterData = filterData;
		//             cell.row.filterGroupByField = filterGroupByField;
		//             ref.instance.template = foundTemplate;
		//             this.app.attachView(ref.hostView);
		//           }
		//         }
		//       }
		//     }
		//   } else if (cell.rowType === 'totalFooter') {
		//     // console.log(cell)
		//     if (this.summaryFooter.includes(cell.column.name)) {
		//       const foundTemplateIndex = this.cellTemplate
		//         .toArray()
		//         .findIndex((t) => t.name === cell.column.name + '_footer');
		//       const foundTemplate =
		//         this.cellTemplate2.toArray()[foundTemplateIndex];
		//       //const filterValue = filter.map((f) => [f.dataField, '=', f.key]);
		//
		//       // console.log(cell);
		//       const element = cell.cellElement.children[0] as Element;
		//       const displayValue = element.textContent;
		//       let factory = this.resolver.resolveComponentFactory(
		//         SummaryGroupTemplateComponent
		//       );
		//       const ref = factory.create(this.injector, [], element);
		//       ref.instance.data = { displayValue };
		//       ref.instance.template = foundTemplate;
		//       this.app.attachView(ref.hostView);
		//     }
		//   }
		// },
	}
}
