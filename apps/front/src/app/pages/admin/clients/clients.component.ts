import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { ClientsFacade } from '@app/pages/admin/clients/clients-facade';
import { AsyncPipe } from '@angular/common';
import { LazyLoadingScriptService } from '@app/components/user-ext/lazy-loading-scripts.service';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';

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

	data: any[] = [
		{ id: 1, name: 'John Doe', age: 30, roleId: 1 },
		{ id: 2, name: 'Jane Smith', age: 25, roleId: 2 },
		// другие данные
	];

	roles: any[] = [
		{ id: 1, name: 'Admin' },
		{ id: 2, name: 'User' },
		// другие роли
	];

	columnsData: any[] = [
		{ dataField: 'id', caption: 'ID', width: 50 },
		{ dataField: 'name', caption: 'Name', width: 200 },
		{ dataField: 'age', caption: 'Age', width: 100 },
		{
			dataField: 'roleId',
			caption: 'Role',
			lookup: {
				dataSource: this.roles,
				valueField: 'id',
				displayField: 'name',
				displayExpr: 'name',
			},
		},
	];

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

	dataSource = [
		{ id: 1, name: 'John', age: 30 },
		{ id: 2, name: 'Jane', age: 25 },
		// другие данные
	];

	columns = [
		{ dataField: 'id', caption: 'ID' },
		{ dataField: 'name', caption: 'Name' },
	];

	// addColumn(column) {
	// 	// this.dataGrid.instance.addColumn(column);
	// }
}
