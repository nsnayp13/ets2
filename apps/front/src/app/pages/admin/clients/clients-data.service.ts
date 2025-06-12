/** переписать на Apollo */
import { Injectable } from '@angular/core';
import { EntityCollectionServiceBase, EntityCollectionServiceElementsFactory } from '@ngrx/data';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';

@Injectable({ providedIn: 'root' })
export class ClientsDataService extends EntityCollectionServiceBase<ClientResponsibleReportResponseDto> {
	constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
		super('Client', serviceElementsFactory);
	}
}
