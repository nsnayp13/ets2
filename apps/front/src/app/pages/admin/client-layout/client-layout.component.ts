import {
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	OnInit,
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
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { GET_CLIENTS, UPDATE_CLIENT_POTENTIAL } from './client.graphql';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// Интерфейс для данных клиентов
interface ClientData {
	id: number;
	potential?: number | null;
	companyId: number;
	departmentId: number;
	responsibleId: number;
	accountFirstDateCreate?: Date | null;
	meetingLastDateCreate?: Date | null;
	isHasAccountEnabled?: boolean;
	company?: {
		id: number;
		name: string;
		code1c: string;
	} | null;
	department?: {
		id: number;
		title: string;
	} | null;
	responsible?: {
		id: number;
		firstName: string;
		secondName: string;
		lastName: string;
		fullName: string;
	} | null;
	accounts?: {
		id: number;
		email?: string | null;
		phone?: string | null;
		active?: boolean;
		apiEnabled?: boolean;
		complexEnabled?: boolean;
		hideCheap?: boolean;
		hideCheapValue?: number;
		maxHitCount?: number | null;
		minOrderSum?: number;
		dateCreate?: Date;
	}[];
	contractors?: {
		id: number;
		title?: string;
		inn?: string;
		kpp?: string;
		code1c?: string;
		uid1c?: string | null;
		firstName?: string;
		secondName?: string;
		lastName?: string;
		fullName?: string;
		typeId: number;
	}[];
}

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
		Splitter,
		Tab,
		Tabs,
		TabList,
		TabPanels,
		TabPanel,
	],
	templateUrl: './client-layout.component.html',
	styleUrl: './client-layout.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ClientLayoutComponent implements OnInit {
	@ViewChild('idTpl', { static: true }) idTpl!: TemplateRef<Any>;

	// Данные клиентов
	public clientData$ = new BehaviorSubject<ClientData[]>([]);
	public loading = new BehaviorSubject<boolean>(false);

	// Флаг для предотвращения множественных обновлений
	private updatingPotentials = new Set<number>();

	constructor(
		private apollo: Apollo,
		private popupDynamicLayoutService: PopupDynamicLayoutService,
		private cdr: ChangeDetectorRef,
		private app: ApplicationRef,
	) {}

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
		this.loadClientData();
	}

	// Загрузка данных клиентов
	private loadClientData(): Promise<void> {
		this.loading.next(true);

		return this.apollo
			.query<{ clients: ClientData[] }>({
				query: GET_CLIENTS,
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				const data = result?.data?.clients || [];
				this.clientData$.next(data);
				this.loading.next(false);
				this.cdr.markForCheck();
			})
			.catch(_error => {
				this.loading.next(false);
			});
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
			await this.loadClientData();
			// eslint-disable-next-line unused-imports/no-unused-vars
		} catch (_error) {
			// console.error('Ошибка обновления потенциала:', error);
			// При ошибке тоже перезагружаем, чтобы вернуть правильное состояние
			await this.loadClientData();
		} finally {
			// Снимаем блокировку
			this.updatingPotentials.delete(clientId);
		}
	}

	dgInstance(event: Any) {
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
						cellTpl: this.idTpl,
					},
					{
						caption: 'Потенциал',
						dataType: 'number',
						dataField: 'potential',
					},
					{
						caption: 'Компания',
						dataType: 'string',
						dataField: 'company.name',
					},
					{
						caption: 'Отдел',
						dataType: 'string',
						dataField: 'department.title',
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
					},
					{
						caption: 'Дата последней встречи',
						dataType: 'datetime',
						dataField: 'meetingLastDateCreate',
					},
					{
						caption: 'Аккаунт включен',
						dataType: 'boolean',
						dataField: 'isHasAccountEnabled',
					},

					{
						caption: 'Статистика',
						columns: [
							{
								caption: 'Сумма пробоев уник нал',
								dataType: 'number',
								dataField: 'clientStatDay.hitsUniqNalPrice',
								format: '#,###',
							},
							{
								caption: 'Кол пробоев',
								dataType: 'number',
								dataField: 'clientStatDay.hitsCount',
								format: '#,###',
							},
							{
								caption: 'Продажи',
								dataType: 'number',
								dataField: 'clientStatDay.saleSum',
								format: '#,###',
							},
						],
					},
				],

				dataSource: this.clientData$.value,

				onCellPrepared: (cell: Any) => {
					//console.log(cell);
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

			this.clientData$.subscribe(data => {
				event.detail.component.option('dataSource', data);
			});
		}, 0);
	}
}
