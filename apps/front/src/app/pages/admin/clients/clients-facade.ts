/** переписать на Apollo */
import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';

@Injectable({
	providedIn: 'root',
})
export class ClientsFacade {
	private clientDataService: EntityCollectionService<ClientResponsibleReportResponseDto>;
	public clients$: Observable<ClientResponsibleReportResponseDto[]>;

	constructor(entityServices: EntityServices) {
		this.clientDataService = entityServices.getEntityCollectionService('Client');
		this.clients$ = this.clientDataService.entities$;

		this.getClientsByDate(this.getCurrentMonth().detail);
	}

	updateClient(key: number, data: Partial<ClientResponsibleReportResponseDto>): void {
		const clientUpdate = { id: key, ...data };
		this.clientDataService.update(clientUpdate);
	}

	getCurrentMonth() {
		const now = new Date();
		const year = now.getFullYear();
		const month = (now.getMonth() + 1).toString().padStart(2, '0');
		return {
			detail: `${year}-${month}-01`,
		};
	}

	getClientsByDate(date: string) {
		this.clientDataService.clearCache();
		this.clientDataService.getWithQuery({ period: date }).subscribe();
	}
}
