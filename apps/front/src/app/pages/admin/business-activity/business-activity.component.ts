import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, switchMap } from 'rxjs';
import { animate, state, style, transition, trigger } from '@angular/animations';
import { LucideAngularModule } from 'lucide-angular';
import { BusinessActivityFacade } from './business-activity.facade';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { CardComponent } from '@ui/components/card/card.component';
import { ProgressBarComponent } from '@ui/components/analytics/progress-bar/progress-bar.component';
import { FormsModule } from '@angular/forms';

import moment from 'moment/moment';
import { SelectDataPickerComponent } from '@ui/components/select-data-picker/select-data-picker.component';
import { EmptyDataComponent } from '@ui/components/empty-data/empty-data.component';
import { TextComponent } from '@ui/components/typography/text/text.component';
import 'moment/locale/ru';
import { LazyLoadingScriptService } from '../user-ext/lazy-loading-scripts.service';
import { TableColumn } from '@ui/components/tables/table/table.types';
import { TableComponent } from '@ui/components/tables/table/table.component';
import { ClientResponsibleReportResponseDto } from '@common/back/models/app/models/client-responsible-report-response-dto';

interface ClientResponsibleReportResponseDtoWithCustomerId
	extends ClientResponsibleReportResponseDto {
	userCustomerId?: number | null;
}

interface BusinessActivityRow {
	off: number;
	plan: number | null;
	fact: number | null;
}

interface ProcessedBusinessActivity extends ClientResponsibleReportResponseDto {
	calls: BusinessActivityRow[];
	fills: BusinessActivityRow[];
	sells: BusinessActivityRow[];
	callsOff: number;
	fillsOff: number;
	sellsOff: number;
	callsOffProgress: number;
	fillsOffProgress: number;
	sellsOffProgress: number;
	userCustomerId: number | null;
	isOpen: boolean;
}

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
	public businessActivity:
		| Observable<ClientResponsibleReportResponseDtoWithCustomerId[]>
		| undefined;
	processedData$: Observable<ProcessedBusinessActivity[]> | undefined;

	public businessActivityData:
		| Observable<ClientResponsibleReportResponseDtoWithCustomerId[]>
		| undefined;
	public progressValue = 50; // Начальное значение

	columnsCalls: TableColumn[] = [
		{ key: 'plan', header: 'План', width: '120px' },
		{ key: 'fact', header: 'Факт', width: '120px' },
		{
			key: 'off',
			header: 'Откл',
			format: (value: number) => {
				if (isNaN(value) || !isFinite(value)) {
					return '—';
				}
				return `${value}%`;
			},
			width: '120px',
		},
	];

	columnsFills: TableColumn[] = [
		{ key: 'plan', header: 'План', width: '120px' },
		{ key: 'fact', header: 'Факт', width: '120px' },
		{
			key: 'off',
			header: 'Откл',
			format: (value: number) => {
				if (isNaN(value) || !isFinite(value)) {
					return '—';
				}
				return `${value}%`;
			},
			width: '120px',
		},
	];

	columnsSells: TableColumn[] = [
		{ key: 'plan', header: 'План', width: '120px' },
		{ key: 'fact', header: 'Факт', width: '120px' },
		{
			key: 'off',
			header: 'Откл',
			format: (value: number) => {
				if (isNaN(value) || !isFinite(value)) {
					return '—';
				}
				return `${value}%`;
			},
			width: '120px',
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
		);
	}

	processData(
		rawData: ClientResponsibleReportResponseDtoWithCustomerId[],
	): Observable<ProcessedBusinessActivity[]> {
		const calculateTableOff = (rows: BusinessActivityRow[]) => {
			const rowsPlanFilled = rows.filter((i: BusinessActivityRow) => (i.plan ?? 0) > 0);
			if (rowsPlanFilled.length === 0) {
				return 0;
			}
			const off = rowsPlanFilled.reduce((total, item) => total + (item.off || 0), 0);
			return Math.round(off / rowsPlanFilled.length) || 0;
		};

		const breakpointPercent = 130;

		const calcRowOff = (plan: number, fact: number) => {
			if (plan !== 0) {
				let percent = Math.round((fact / plan) * 100);
				percent = percent > breakpointPercent ? breakpointPercent : percent;
				return percent;
			}
			return '-';
		};

		const calcMarginOff = (fact: number) => {
			return calcRowOff(40, fact);
		};

		return new Observable<ProcessedBusinessActivity[]>(observer => {
			let processed: ProcessedBusinessActivity[] = rawData.map(item => ({
				...item,
				calls: [
					{
						plan: item.clientsNewPlan,
						fact: item.clientsNew,
						off: calcRowOff(item.clientsNewPlan, item.clientsNew) as number,
					},
					{
						plan: item.callsClientsFDMPlan,
						fact: item.callsClientsFDM,
						off: calcRowOff(item.callsClientsFDMPlan, item.callsClientsFDM) as number,
					},
					{
						plan: item.meetingsPlan,
						fact: item.meetings,
						off: calcRowOff(item.meetingsPlan, item.meetings) as number,
					},
				],
				fills: [
					{
						plan: item.potentialPositivePlan,
						fact: item.potentialPositive,
						off: calcRowOff(
							item.potentialPositivePlan,
							item.potentialPositive,
						) as number,
					},
					{
						plan: item.potentialNegativePlan,
						fact: item.potentialNegative,
						off: item.potentialNegative === 0 ? 100 : 0,
					},
					{
						plan: item.potentialFillPlan,
						fact: item.potentialFill,
						off: calcRowOff(item.potentialFillPlan, item.potentialFill) as number,
					},
					{
						plan: item.clientsNow,
						fact: item.clientsNow - item.clientsNowUnfilled,
						off: calcRowOff(
							item.clientsNow,
							item.clientsNow - item.clientsNowUnfilled,
						) as number,
					},
				],
				sells: [
					{
						plan: item.realizationClientsNewPlan,
						fact: item.realizationClientsNew,
						off: calcRowOff(
							item.realizationClientsNewPlan,
							item.realizationClientsNew,
						) as number,
					},
					{
						plan: item.realizationClientsNewSumPlan,
						fact: item.realizationClientsNewSum,
						off: calcRowOff(
							item.realizationClientsNewSumPlan,
							item.realizationClientsNewSum,
						) as number,
					},
					{
						plan: 40,
						fact: item.margin,
						off: calcMarginOff(item.margin) as number,
					},
				],
				callsOff: 0,
				fillsOff: 0,
				sellsOff: 0,
				callsOffProgress: 0,
				fillsOffProgress: 0,
				sellsOffProgress: 0,
				userCustomerId: item.userCustomerId ?? null,
				isOpen: false,
			}));

			processed = processed.map(item => ({
				...item,
				callsOff: calculateTableOff(item.calls),
				fillsOff: calculateTableOff(item.fills),
				sellsOff: calculateTableOff(item.sells),
			}));

			processed = processed.map(item => ({
				...item,
				callsOffProgress: Math.round(((item.callsOff ?? 0) / 300) * 100),
				fillsOffProgress: Math.round(((item.fillsOff ?? 0) / 300) * 100),
				sellsOffProgress: Math.round(((item.sellsOff ?? 0) / 300) * 100),
			}));

			observer.next(processed);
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

	toggleItem(item: { isOpen: boolean }) {
		item.isOpen = !item.isOpen;
	}

	get generateDates(): string[] {
		moment.locale('ru');

		const dates: string[] = [];
		const currentDate = moment().startOf('month');

		for (let i = -6; i <= 1; i++) {
			const date = currentDate.clone().add(i, 'months').format('MMMM YYYY');
			dates.push(date);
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
