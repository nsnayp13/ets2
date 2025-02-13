import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  OnInit,
} from '@angular/core';
import {lastValueFrom, Observable} from 'rxjs';
import {ClientsFacade} from '@app/pages/admin/clients/clients-facade';
import {AsyncPipe} from '@angular/common';
import {LazyLoadingScriptService} from '@app/components/user-ext/lazy-loading-scripts.service';
import {
  ClientResponsibleReportResponseDto
} from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';
import {ChangeData} from '@ets/types';
import moment from 'moment';

@Component({
  selector: 'ets-clients',
  imports: [AsyncPipe],
  templateUrl: './clients.component.html',
  styleUrl: './clients.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {ngSkipHydration: 'true'},
})
export class ClientsComponent implements OnInit, AfterViewInit {
  public clients: Observable<ClientResponsibleReportResponseDto[]> | undefined;
  public clientsData: Observable<ClientResponsibleReportResponseDto[]> | undefined;

  private isLoading = false;
  private editRowKey?: null = null;
  public typePreparing: Array<string> = ['Plan'];
  currentDate: object | undefined;
  private instance!: any
  private selectedDate: any
  loaded = false

  constructor(
    private clientsFacade: ClientsFacade,
    private lazyLoadScriptService: LazyLoadingScriptService,
    public cd: ChangeDetectorRef,
  ) {
  }

  ngOnInit() {
    // this.clients = this.clientsFacade.getClientsData();
    this.clientsData = this.clientsFacade.getClientsDataEntities();

    this.loadClientsData(this.getCurrentMonth());
    this.loaded = true
  }

  ngAfterViewInit() {
    this.lazyLoadScriptService
      .loadScript('./assets/web-components/dev-extreme/browser/main.js')
      .subscribe();
    this.lazyLoadScriptService
      .loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
      .subscribe();
  }

  onSaving(e: any) {
    const change: ChangeData = e?.detail!.changes[0];
    if (change) {
      e.promise = this.processSaving(change)
    }
    e.cancel = false
  }

  async processSaving(change: any) {
    this.isLoading = true;

    // try  {
    if (change.type == 'update') {
      if (change.data) {
        await this.clientsFacade.updateClient(change.key, change.data);

      }
    }
    this.editRowKey = null;
    this.loaded = true
    this.isLoading = false;
    setTimeout(() => this.loadClientsData(this.selectedDate), 20)


    // } finally {
    //
    //   await this.loadClientsData(this.selectedDate);
    // }
  }

  getCurrentMonth() {
    const now = new Date(); // Текущая дата
    const year = now.getFullYear(); // Год (например, 2025)
    const month = (now.getMonth() + 1).toString().padStart(2, '0'); // Месяц (от 01 до 12)
    return {
      detail: `${year}-${month}-01`,
    };
  }

  async loadClientsData(selectedDate: any) {
    if (selectedDate.detail) {

      this.selectedDate = selectedDate;
      const data = await lastValueFrom(this.clientsFacade.getOrdersByDate(this.selectedDate.detail));
      this.clientsData = data
      if (this.instance) {

        this.instance.option('dataSource', this.clientsData)
        this.instance.refresh()
      }


    }

    this.cd.detectChanges();

    //
    // this.clientsData = this.clientsFacade.getClientsDataEntities().pipe(
    // 	map((clients: ClientResponsibleReportResponseDto[]) =>
    // 		clients.filter(client => {
    // 			const clientMonth = this.formatDateToMonth(client.period); // Форматируем дату клиента
    // 			const selectedMonth = this.formatDateToMonth(selectedDate.detail); // Форматируем выбранную дату
    //
    // 			console.log('clientMonth', clientMonth);
    // 			console.log('selectedMonth', selectedMonth);
    // 			return clientMonth === selectedMonth; // Сравниваем месяцы
    // 		}),
    // 	),
    // );

    // this.clientsFacade.getOrdersByDate(date.detail);
  }

  // Метод для форматирования даты до YYYY-MM
  formatDateToMonth(dateString: string): string {
    return moment(dateString).format('YYYY-MM'); // Используем moment.js
  }

  getDgInstance($event: any) {


    const component = $event.detail.component
    this.instance = component


    setTimeout(() => {
      this.instance.option('allowColumnResizing', true)
      this.instance.option('repaintChangesOnly', true)
      this.instance.option('columns', [
        {dataField: 'user', caption: 'Сотрудник'},
        //{dataField: 'id', caption: 'id'},
        {dataField: 'clientsNewPlan', caption: 'Кол-во новых клиентов', dataType: 'number'},
        {
          dataField: 'clientsNewWithPotentialPlan',
          caption: 'Кол-во новых клиентов с уст потенциалом',
          dataType: 'number'
        },
        {dataField: 'meetingsPlan', caption: 'Кол-во встреч', dataType: 'number'},
        {
          dataField: 'callsClientsFDMPlan',
          caption: 'Кол-во обзвоненных текущих клиентов - кроме новых',
          dataType: 'number'
        },
        {dataField: 'callsClientsNewPlan', caption: 'Кол-во обзвоненных новых клиентов', dataType: 'number'},
        {dataField: 'realizationClientsNewPlan', caption: 'Кол-во новых клиентов с реализациями', dataType: 'number'},
        {dataField: 'realizationClientsNewSumPlan', caption: 'Сумма продаж новым клиентам руб', dataType: 'number'},
        {dataField: 'potentialPositivePlan', caption: 'Прирост потенциала руб', dataType: 'number'},
        {dataField: 'potentialNegativePlan', caption: 'Убывание потенциала руб', dataType: 'number'},
        {dataField: 'potentialFillPlan', caption: 'Соответствие план потенциал - %', dataType: 'number'},
        // {dataField: 'clientsNewPlan', caption: 'Кол-во новых клиентов'},
        // {dataField: 'clientsNewPlan', caption: 'Кол-во новых клиентов'},
        // {dataField: 'clientsNewPlan', caption: 'Кол-во новых клиентов'}
      ])
      //this.instance.option('dataSource', [{id: 1}])
      this.instance.option('dataSource', this.clientsData)
      this.instance.repaint()
    })


    // console.log('$event getDgInstance', component);
    // console.log('$event getDgInstance', component.option('columns'));
    // component.addColumn({caption: 'awdwadwdawd'})
    // component.repaint()

  }
}

// 14, 22, 25, 41,45,47,54,55,64,85,92,96
