/** переписать на Apollo */
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { Observable } from 'rxjs';
import { CallProviderResponse } from '@ets/types';

@Injectable({
	providedIn: 'root',
})
export class CallProviderFacadeService {
	public callProviderDataEntities$!: Observable<CallProviderResponse[]>;
	private callProviderDataService: EntityCollectionService<CallProviderResponse>;

	constructor(entityServices: EntityServices) {
		this.callProviderDataService = entityServices.getEntityCollectionService('CallProvider');
		this.callProviderDataEntities$ = this.callProviderDataService.entities$;
	}

	public getCallProviderData() {
		this.callProviderDataService.getAll();
	}
}
