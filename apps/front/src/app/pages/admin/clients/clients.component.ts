import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ClientsFacade } from '@app/pages/admin/clients/clients-facade';
import { AsyncPipe } from '@angular/common';
import { LazyLoadingScriptService } from '@app/components/user-ext/lazy-loading-scripts.service';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';
import { ChangeData } from '@ets/types';

@Component({
	selector: 'ets-clients',
	imports: [AsyncPipe],
	templateUrl: './clients.component.html',
	styleUrl: './clients.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	host: { ngSkipHydration: 'true' },
})
export class ClientsComponent implements OnInit, AfterViewInit {
	public clients: Observable<ClientResponsibleReportResponseDto[]> | undefined;
	public clientsData: Observable<ClientResponsibleReportResponseDto[]> | undefined;

	private isLoading = false;
	private editRowKey?: null = null;
	public typePreparing: Array<string> = ['Plan'];
	private selectedDateFromDataBox: string | null = null; // Переменная для хранения даты
	currentDate: object | undefined;

	constructor(
		private clientsFacade: ClientsFacade,
		private lazyLoadScriptService: LazyLoadingScriptService,
	) {}

	ngOnInit() {
		this.clients = this.clientsFacade.getClientsData();
		this.clientsData = this.clientsFacade.getClientsDataEntities();
		this.onDateSelected(this.getCurrentDate());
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

	getCurrentDate(): object {
		const date = new Date();
		const year = date.getFullYear();
		const month = ('0' + (date.getMonth() + 1)).slice(-2); // Добавляем ведущий ноль
		const day = ('0' + date.getDate()).slice(-2); // Добавляем ведущий ноль
		return {
			detail: `${year}-${month}-${day}`,
		};
	}

	formatDate(dateString: string): string {
		const date = new Date(dateString);
		const year = date.getFullYear();
		const month = ('0' + (date.getMonth() + 1)).slice(-2); // добавляем ведущий ноль
		const day = ('0' + date.getDate()).slice(-2); // добавляем ведущий ноль
		return `${year}-${month}-${day}`;
	}

	onDateSelected(date: any): void {
		// Получаем всех клиентов и фильтруем по полю period
		this.clientsData = this.clientsFacade.getClientsDataEntities().pipe(
			map(
				(clients: ClientResponsibleReportResponseDto[]) =>
					clients.filter(client => this.formatDate(client.period) === date.detail), // замените date.detail на нужное значение
			),
		);

		// this.clientsData = this.clientsFacade.getOrdersByDate(date.detail);
		// this.clientsFacade.getOrdersByDate(date.detail);
	}
}
