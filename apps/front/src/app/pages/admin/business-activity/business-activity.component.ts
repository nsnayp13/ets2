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
	],
	templateUrl: './business-activity.component.html',
	styleUrl: './business-activity.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	animations: [
		trigger('slideToggle', [
			state('open', style({ height: '*', opacity: 1 })),
			state('closed', style({ height: '0px', opacity: 0, overflow: 'hidden' })),
			transition('open <=> closed', animate('100ms ease-in-out')),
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
	public isTableOpen = false;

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
			clientsNow: number;
			clientsNowPlan: number;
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
		}[],
	) {
		return new Observable<any>(observer => {
			observer.next({
				calls: rawData.map(item => [
					{
						plan: item.clientsNowPlan,
						fact: item.clientsNow,
						off: item.clientsNow/item.clientsNowPlan*100
					},
					{
						plan: item.callsClientsFDMPlan,
						fact: item.callsClientsFDM,
						off: item.callsClientsFDM/item.callsClientsFDMPlan*100
					},
					{ plan: item.meetingsPlan,
            fact: item.meetings,
            off: item.meetings/item.meetingsPlan*100 },
				]),
				fills: rawData.map(item => [
					{
						plan: item.potentialPositivePlan,
						fact: item.potentialPositive,
						off: item.potentialPositive/item.potentialPositivePlan*100
					},
					{
						plan: item.potentialNegativePlan,
						fact: item.potentialNegative,
						off: item.potentialNegative/item.potentialNegativePlan*100
					},
					{ plan: item.potentialFillPlan,
            fact: item.potentialFill,
            off: item.potentialFill/item.potentialFillPlan*100 },
					{ plan: item.clientsNowUnfilledPlan,
            fact: item.clientsNowUnfilled,
            off: item.clientsNowUnfilled/item.clientsNowUnfilledPlan*100
          },
				]),
				sells: rawData.map(item => [
					{
						plan: item.realizationClientsNewPlan,
						fact: item.realizationClientsNew,
						off: item.realizationClientsNew/item.realizationClientsNewPlan*100,
					},
					{
						plan: item.realizationClientsNewSumPlan,
						fact: item.realizationClientsNewSum,
						off: item.realizationClientsNewSum/item.realizationClientsNewSumPlan*100,
					},
					{ plan: item.marginPlan,
            fact: item.margin,
            off: item.margin/item.marginPlan*100
          },
				]),
			});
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

	toggleTable() {
		this.isTableOpen = !this.isTableOpen;
	}
}
