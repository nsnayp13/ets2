import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  OnInit,
} from '@angular/core';
import {CommonModule} from '@angular/common';
import {LazyLoadingScriptService} from '@app/pages/user-ext/lazy-loading-scripts.service';
import {Observable, switchMap, tap} from 'rxjs';
import {animate, state, style, transition, trigger} from '@angular/animations';
import {LucideAngularModule} from 'lucide-angular';
import {BusinessActivityFacade} from '@app/pages/admin/business-activity/business-activity.facade';
import {TableColumn} from '@app/shared/components/table/table.types';
import {TableComponent} from '@app/shared/components/table/table.component';
import {HeadlineComponent} from '@app/shared/components/typography/headline/headline.component';
import {CardComponent} from '@app/shared/components/card/card.component';
import {ProgressBarComponent} from '@app/shared/components/analytics/progress-bar/progress-bar.component';
import {FormsModule} from '@angular/forms';

import moment from 'moment/moment';
import {environment} from "@environments/environment";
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

    ],
    templateUrl: './business-activity.component.html',
    styleUrl: './business-activity.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    animations: [
        trigger('slideToggle', [
            state('closed', style({height: '0px', opacity: 0})),
            state('open', style({height: '*', opacity: 1})),
            transition('closed <=> open', animate('100ms ease-in-out')),
        ]),
        trigger('rotateIcon', [
            state('closed', style({transform: 'rotate(0deg)'})),
            state('open', style({transform: 'rotate(90deg)'})),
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
        {key: 'plan', header: 'План', width: '100px'},
        {key: 'fact', header: 'Факт'},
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
        {key: 'plan', header: 'План', width: '100px'},
        {key: 'fact', header: 'Факт'},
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
        {key: 'plan', header: 'План', width: '100px'},
        {key: 'fact', header: 'Факт'},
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
    ) {
    }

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
            clientsNow: number;
            userCustomerId: number;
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
            return Math.round(off / rowsPlanFilled.length) || 0;
        };

        const breakpointPercent = 130

        const calcRowOff = (plan: number, fact: number) => {

            if (plan !== 0) {
                let percent = (Math.round((fact / plan) * 100));
                percent = percent > breakpointPercent ? breakpointPercent : percent;
                return percent;
            }
            return '-'
        }

        const calcMarginOff = (fact: number) => {

            return calcRowOff(40, fact)
        }

        return new Observable<any>(observer => {
            let data = [...rawData];

            data = data.map(item => ({
                ...item,

                ...{
                    calls: [
                        {
                            plan: item.clientsNewPlan,
                            fact: item.clientsNew,
                            off: calcRowOff(item.clientsNewPlan, item.clientsNew)
                        },
                        {
                            plan: item.callsClientsFDMPlan,
                            fact: item.callsClientsFDM,
                            off: calcRowOff(item.callsClientsFDMPlan, item.callsClientsFDM)
                        },
                        {
                            plan: item.meetingsPlan,
                            fact: item.meetings,
                            off: calcRowOff(item.meetingsPlan, item.meetings)
                        },
                    ],
                    fills: [
                        {
                            plan: item.potentialPositivePlan,
                            fact: item.potentialPositive,
                            off: calcRowOff(item.potentialPositivePlan, item.potentialPositive)
                        },
                        {
                            plan: item.potentialNegativePlan,
                            fact: item.potentialNegative,
                            off: item.potentialNegative === 0 ? 100 : 0
                        },
                        {
                            plan: item.potentialFillPlan,
                            fact: item.potentialFill,
                            off: calcRowOff(item.potentialFillPlan, item.potentialFill)
                        },
                        {
                            plan: item.clientsNow,
                            fact: item.clientsNow - item.clientsNowUnfilled,
                            off: calcRowOff(item.clientsNow, item.clientsNow - item.clientsNowUnfilled)
                        },
                    ],
                    sells: [
                        {
                            plan: item.realizationClientsNewPlan,
                            fact: item.realizationClientsNew,
                            off: calcRowOff(item.realizationClientsNewPlan, item.realizationClientsNew)
                        },
                        {
                            plan: item.realizationClientsNewSumPlan,
                            fact: item.realizationClientsNewSum,
                            off: calcRowOff(item.realizationClientsNewSumPlan, item.realizationClientsNewSum)
                        },
                        {
                            plan: 40,
                            fact: item.margin,
                            off: calcMarginOff(item.margin)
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

    generateDates(): string[] {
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
