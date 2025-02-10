import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';

@Injectable({
	providedIn: 'root',
})
export class ClientsFacade {
	public clientDataEntities$!: Observable<ClientResponsibleReportResponseDto[]>;
	private clientDataService: EntityCollectionService<ClientResponsibleReportResponseDto>;

	constructor(private entityServices: EntityServices) {
		this.clientDataService = entityServices.getEntityCollectionService('Client');
		this.clientDataEntities$ = this.clientDataService.entities$;
	}

	public getClientsData() {
		return this.clientDataService.getAll();
	}

	public getClientsDataEntities() {
		return this.clientDataEntities$;
	}
}
