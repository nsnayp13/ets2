import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	OnInit,
} from '@angular/core';
import { Observable } from 'rxjs';
import { ClientsFacade } from '@app/pages/admin/clients/clients-facade';
import { AsyncPipe } from '@angular/common';
import { LazyLoadingScriptService } from '@app/components/user-ext/lazy-loading-scripts.service';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';
import { ChangeData } from '@ets/types';
import moment from 'moment';

@Component({
	selector: 'ets-clients',
	imports: [AsyncPipe],
	templateUrl: './clients.component.html',
	styleUrl: './clients.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { ngSkipHydration: 'true' },
})
export class ClientsComponent implements OnInit, AfterViewInit {
	public clients: Observable<ClientResponsibleReportResponseDto[]> | undefined;
	public clientsData: Observable<ClientResponsibleReportResponseDto[]> | undefined;

	private isLoading = false;
	private editRowKey?: null = null;
	public typePreparing: Array<string> = ['Plan'];
	currentDate: object | undefined;

	constructor(
		private clientsFacade: ClientsFacade,
		private lazyLoadScriptService: LazyLoadingScriptService,
		public cd: ChangeDetectorRef,
	) {}

	ngOnInit() {
		// this.clients = this.clientsFacade.getClientsData();
		this.clientsData = this.clientsFacade.getClientsDataEntities();

		this.loadClientsData(this.getCurrentMonth());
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

		console.log('change', change);

		if (change) {
			e.cancel = true;
			e.promise = this.processSaving(change);
		}
	}

	private async processSaving(change: any) {
		this.isLoading = true;

		try {
			if (change.type == 'update') {
				if (change.data) {
					this.clientsFacade.updateClient(change.key, change.data);
				}
			}

			this.editRowKey = null;
		} finally {
			this.isLoading = false;
		}
	}

	getCurrentMonth() {
		const now = new Date(); // Текущая дата
		const year = now.getFullYear(); // Год (например, 2025)
		const month = (now.getMonth() + 1).toString().padStart(2, '0'); // Месяц (от 01 до 12)
		return {
			detail: `${year}-${month}-01`,
		};
	}

	loadClientsData(selectedDate: any) {
		if (selectedDate.detail) {
			this.clientsData = this.clientsFacade.getOrdersByDate(selectedDate.detail);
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
		console.log('$event getDgInstance', $event);
	}
}
