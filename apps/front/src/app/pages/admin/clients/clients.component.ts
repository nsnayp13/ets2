import {
	AfterViewInit,
	ChangeDetectionStrategy,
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

@Component({
  selector: 'ets-clients',
  imports: [AsyncPipe],
  templateUrl: './clients.component.html',
  styleUrl: './clients.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { ngSkipHydration: 'true' },
  standalone: true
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
	) {}

	ngOnInit() {
	  this.clientsFacade.getClientsByDate(this.getCurrentMonth().detail);
    this.clientsData = this.clientsFacade.clients$;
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

	getCurrentMonth() {
		const now = new Date();
		const year = now.getFullYear();
		const month = (now.getMonth() + 1).toString().padStart(2, '0');
		return {
			detail: `${year}-${month}-01`,
		};
	}

	loadClientsData(selectedDate: any) {
    console.log('selectedDate', selectedDate);

    if (selectedDate.detail) {
      this.clientsFacade.getClientsByDate(selectedDate.detail);
    }
	}

	getDgInstance($event: any) {
		console.log('getDgInstance', $event);
	}
}
