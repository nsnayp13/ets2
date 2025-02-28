import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LazyLoadingScriptService } from '@app/pages/user-ext/lazy-loading-scripts.service';
import { interval, Observable, of, startWith, switchMap, tap } from 'rxjs';
import { animate, state, style, transition, trigger } from '@angular/animations';
import { LucideAngularModule } from 'lucide-angular';
import { BusinessActivityFacade } from '@app/pages/admin/business-activity/business-activity.facade';
import { TableColumn } from '@app/shared/components/table/table.types';
import { TableComponent } from '@app/shared/components/table/table.component';
import { HeadlineComponent } from '@app/shared/components/typography/headline/headline.component';
import { CardComponent } from '@app/shared/components/card/card.component';
import { ProgressBarComponent } from '@app/shared/components/analytics/progress-bar/progress-bar.component';
import { FormsModule } from '@angular/forms';
import { AvatarComponent } from '@app/shared/components/avatar/avatar.component';
import moment from 'moment/moment';
import { SelectDataPickerComponent } from '@app/shared/components/select-data-picker/select-data-picker.component';
import { EmptyDataComponent } from '@app/shared/components/empty-data/empty-data.component';
import { TextComponent } from '@app/shared/components/typography/text/text.component';

@Component({
	selector: 'ets-business-activity',
	imports: [
		CommonModule,
		LucideAngularModule,
		TableComponent,
		HeadlineComponent,
		CardComponent,
		ProgressBarComponent,
		FormsModule,
		AvatarComponent,
		SelectDataPickerComponent,
		EmptyDataComponent,
		TextComponent,
	],
	templateUrl: './business-activity.component.html',
	styleUrl: './business-activity.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	animations: [
		trigger('slideToggle', [
			state('closed', style({ height: '0px', opacity: 0 })),
			state('open', style({ height: '*', opacity: 1 })),
			transition('closed <=> open', animate('100ms ease-in-out')),
		]),
		trigger('rotateIcon', [
			state('closed', style({ transform: 'rotate(0deg)' })),
			state('open', style({ transform: 'rotate(90deg)' })),
			transition('closed <=> open', animate('100ms ease-in-out')),
		]),
	],
})
export class BusinessActivityComponent implements OnInit, AfterViewInit {
	public businessActivity: Observable<any[]> | undefined;
	processedData$: Observable<any> | undefined; // Observable для хранения обработанных данных

	public businessActivityData: Observable<any[]> | undefined;
	public progressValue = 50; // Начальное значение
	// public isTableOpen = false;

	selectedDate = '';
	dates: string[] = ['2024-02-25', '2024-02-26', '2024-02-27', '2024-02-28'];

	columnsCalls: TableColumn[] = [
		{ key: 'plan', header: 'План', width: '100px' },
		{ key: 'fact', header: 'Факт' },
		{
			key: 'off',
			header: 'Откл',
			format: (value: number) => {
				if (isNaN(value) || !isFinite(value)) {
					return '—'; // Возвращаем прочерк, если значение NaN или Infinity
				}
				return `${value}%`; // Возвращаем отформатированное значение
			},
		},
	];

	columnsFills: TableColumn[] = [
		{ key: 'plan', header: 'План', width: '100px' },
		{ key: 'fact', header: 'Факт' },
		{
			key: 'off',
			header: 'Откл',
			format: (value: number) => {
				if (isNaN(value) || !isFinite(value)) {
					return '—'; // Возвращаем прочерк, если значение NaN или Infinity
				}
				return `${value}%`; // Возвращаем отформатированное значение
			},
		},
	];

	columnsSells: TableColumn[] = [
		{ key: 'plan', header: 'План', width: '100px' },
		{ key: 'fact', header: 'Факт' },
		{
			key: 'off',
			header: 'Откл',
			format: (value: number) => {
				if (isNaN(value) || !isFinite(value)) {
					return '—'; // Возвращаем прочерк, если значение NaN или Infinity
				}
				return `${value}%`; // Возвращаем отформатированное значение
			}, // Форматирование показателя
		},
	];

	rowCalls = [
		'Количество новых клиентов',
		'Созвонов с действующими клиентами',
		'Встречи с клиентами в тек месяце',
	]; // Названия строк
	rowFills = [
		'Заведенный потенциал в тек месяце',
		'Выбывший потенциал в тек месяце',
		'Соответствие потенциала и продаж',
		'Заполнение полей карточек клиента',
	]; // Названия строк
	rowSells = [
		'Продажи новым клиентам',
		'Сумма покупок по новым клиентам',
		'Удержание наценки свыше 40%',
	]; // Названия строк

	rowNameColumnCalls: TableColumn = {
		key: 'rowName',
		header: 'Общается', // Заголовок колонки с названиями строк
	};

	rowNameColumnFills: TableColumn = {
		key: 'rowName',
		header: 'Заполняет', // Заголовок колонки с названиями строк
	};

	rowNameColumnSells: TableColumn = {
		key: 'rowName',
		header: 'Продает', // Заголовок колонки с названиями строк
	};

	constructor(
		private businessActivityFacade: BusinessActivityFacade,
		private lazyLoadScriptService: LazyLoadingScriptService,
	) {}

	ngOnInit() {
		this.businessActivityData = this.businessActivityFacade.businessActivity$;

		this.processedData$ = this.businessActivityData.pipe(
			switchMap(data => this.processData(data)), // Обработка данных
			tap(value => console.log('Processed Data:', value)), // Логирование для отладки
		);
	}

	processData(
		rawData: {
			clientsNew: number;
			clientsNewPlan: number;
			callsClientsFDM: number;
			callsClientsFDMPlan: number;
			meetings: number;
			meetingsPlan: number;
			potentialPositive: number;
			potentialPositivePlan: number;
			potentialNegative: number;
			potentialNegativePlan: number;
			potentialFill: number;
			potentialFillPlan: number;
			clientsNowUnfilled: number;
			clientsNowUnfilledPlan: number;
			realizationClientsNew: number;
			realizationClientsNewPlan: number;
			realizationClientsNewSum: number;
			realizationClientsNewSumPlan: number;
			margin: number;
			marginPlan: number;
			user: string;
		}[],
	) {
		const calculateTableOff = (rows: { off: number; plan: number | null }[]) => {
			// Фильтруем строки, где plan > 0
			const rowsPlanFilled = rows.filter((i: any) => i.plan > 0);

			// Если после фильтрации нет строк, возвращаем 0
			if (rowsPlanFilled.length === 0) {
				return 0;
			}

			// Рассчитываем сумму off
			const off = rowsPlanFilled.reduce((total, item) => total + (item.off || 0), 0);

			// Возвращаем результат, округленный до 2 знаков после запятой
			return off / rowsPlanFilled.length || 0;
		};

		return new Observable<any>(observer => {
			let data = [...rawData];

			data = data.map(item => ({
				...item,
				...{
					calls: [
						{
							plan: item.clientsNewPlan,
							fact: item.clientsNew,
							off:
								item.clientsNew && item.clientsNewPlan && item.clientsNewPlan !== 0
									? Math.round((item.clientsNew / item.clientsNewPlan) * 100)
									: '-',
						},
						{
							plan: item.callsClientsFDMPlan,
							fact: item.callsClientsFDM,
							off:
								item.callsClientsFDM &&
								item.callsClientsFDMPlan &&
								item.callsClientsFDMPlan !== 0
									? Math.round(
											(item.callsClientsFDM / item.callsClientsFDMPlan) * 100,
										)
									: '-',
						},
						{
							plan: item.meetingsPlan,
							fact: item.meetings,
							off:
								item.meetings && item.meetingsPlan && item.meetingsPlan !== 0
									? Math.round((item.meetings / item.meetingsPlan) * 100)
									: '-',
						},
					],
					fills: [
						{
							plan: item.potentialPositivePlan,
							fact: item.potentialPositive,
							off:
								item.potentialPositive &&
								item.potentialPositivePlan &&
								item.potentialPositivePlan !== 0
									? Math.round(
											(item.potentialPositive / item.potentialPositivePlan) *
												100,
										)
									: '-',
						},
						{
							plan: item.potentialNegativePlan,
							fact: item.potentialNegative,
							off:
								item.potentialNegative &&
								item.potentialNegativePlan &&
								item.potentialNegativePlan !== 0
									? Math.round(
											(item.potentialNegative / item.potentialNegativePlan) *
												100,
										)
									: '-',
						},
						{
							plan: item.potentialFillPlan,
							fact: item.potentialFill,
							off:
								item.potentialFill &&
								item.potentialFillPlan &&
								item.potentialFillPlan !== 0
									? Math.round(
											(item.potentialFill / item.potentialFillPlan) * 100,
										)
									: '-',
						},
						{
							plan: item.clientsNowUnfilledPlan,
							fact: item.clientsNowUnfilled,
							off:
								item.clientsNowUnfilled &&
								item.clientsNowUnfilledPlan &&
								item.clientsNowUnfilledPlan !== 0
									? Math.round(
											(item.clientsNowUnfilled /
												item.clientsNowUnfilledPlan) *
												100,
										)
									: '-',
						},
					],
					sells: [
						{
							plan: item.realizationClientsNewPlan,
							fact: item.realizationClientsNew,
							off:
								item.realizationClientsNew &&
								item.realizationClientsNewPlan &&
								item.realizationClientsNewPlan !== 0
									? Math.round(
											(item.realizationClientsNew /
												item.realizationClientsNewPlan) *
												100,
										)
									: '-',
						},
						{
							plan: item.realizationClientsNewSumPlan,
							fact: item.realizationClientsNewSum,
							off:
								item.realizationClientsNewSum &&
								item.realizationClientsNewSumPlan &&
								item.realizationClientsNewSumPlan !== 0
									? Math.round(
											(item.realizationClientsNewSum /
												item.realizationClientsNewSumPlan) *
												100,
										)
									: '-',
						},
						{
							plan: item.marginPlan,
							fact: item.margin,
							off:
								item.margin && item.marginPlan && item.marginPlan !== 0
									? Math.round((item.margin / item.marginPlan) * 100)
									: '-',
						},
					],
				},
			}));

			data = data.map(item => ({
				...item,
				...{
					callsOff: calculateTableOff((item as any).calls),
					fillsOff: calculateTableOff((item as any).fills),
					sellsOff: calculateTableOff((item as any).sells),
				},
			}));
			data = data.map((item: any) => ({
				...item,
				...{
					callsOffProgress: Math.round(((item.callsOff ?? 0) / 300) * 100),
					fillsOffProgress: Math.round(((item.fillsOff ?? 0) / 300) * 100),
					sellsOffProgress: Math.round(((item.sellsOff ?? 0) / 300) * 100),
				},
			}));

			observer.next(data);
		});
	}

	ngAfterViewInit() {
		this.lazyLoadScriptService
			.loadScript('./assets/web-components/dev-extreme/browser/main.js')
			.subscribe();
		this.lazyLoadScriptService
			.loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
			.subscribe();
	}

	toggleItem(item: any) {
		item.isOpen = !item.isOpen;
	}

	get generateDates(): string[] {
		const dates: string[] = []; // Массив для хранения дат
		const currentDate = moment().startOf('month'); // Текущая дата с днем 01

		// Генерация дат от -6 месяцев до +1 месяца
		for (let i = -6; i <= 1; i++) {
			const date = currentDate.clone().add(i, 'months').format('YYYY-MM-DD'); // Добавляем i месяцев и форматируем
			dates.push(date); // Добавляем дату в массив
		}

		return dates;
	}

	get currentMonth() {
		return this.businessActivityFacade.getCurrentMonth();
	}

	onDateSelected(month: string) {
		this.businessActivityFacade.getClientsByDate(month);
	}
}
