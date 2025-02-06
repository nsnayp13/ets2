import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/models/app/models/client-responsible-report-response-dto';
import { ClientsFacade } from '@app/pages/admin/clients/clients-facade';
import { AsyncPipe, JsonPipe } from '@angular/common';
import { LazyLoadingScriptService } from '@app/components/user-ext/lazy-loading-scripts.service';

@Component({
	selector: 'ets-clients',
	imports: [AsyncPipe, JsonPipe],
	templateUrl: './clients.component.html',
	styleUrl: './clients.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	host: { ngSkipHydration: 'true' },
})
export class ClientsComponent implements OnInit, AfterViewInit {
	public clients: Observable<ClientResponsibleReportResponseDto[]> | undefined;
	public clientsData: Observable<ClientResponsibleReportResponseDto[]> | undefined;

	constructor(
		private clientsFacade: ClientsFacade,
		private lazyLoadScriptService: LazyLoadingScriptService,
	) {}

	ngOnInit() {
		this.clients = this.clientsFacade.getClientsData();
		this.clientsData = this.clientsFacade.getClientsDataEntities();

		console.log('clientsData', this.clients);
	}

	ngAfterViewInit() {
		this.lazyLoadScriptService
			.loadScript('./assets/web-components/dev-extreme/browser/main.js')
			.subscribe();
		this.lazyLoadScriptService
			.loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
			.subscribe();
	}

	onSaving($event: any) {}
}
