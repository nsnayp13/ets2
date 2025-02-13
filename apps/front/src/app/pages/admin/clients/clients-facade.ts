import { map, mergeMap, Observable, of, tap } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';

@Injectable({
	providedIn: 'root',
})
export class ClientsFacade {
	private clientDataService: EntityCollectionService<ClientResponsibleReportResponseDto>;
  public clients$: Observable<ClientResponsibleReportResponseDto[]>;

	constructor(private entityServices: EntityServices) {
		this.clientDataService = entityServices.getEntityCollectionService('Client');
		this.clients$ = this.clientDataService.entities$;
	}

  updateClient(key: number, data: Partial<ClientResponsibleReportResponseDto>): void {
    const clientUpdate = { id: key, ...data };
    this.clientDataService.update(clientUpdate);
  }

	getClientsByDate(date: string) {
    this.clientDataService.clearCache();
    this.clientDataService.getWithQuery({ period: date });
  }
}
