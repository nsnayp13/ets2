import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { Observable } from 'rxjs';
import { CallProviderResponse } from '@ets/types';

@Injectable({
  providedIn: 'root'
})
export class CallProviderServiceFacade {
    public callProviderDataEntities$!: Observable<CallProviderResponse[]>;
    private callProviderDataService: EntityCollectionService<CallProviderResponse>;

    constructor(
      private entityServices: EntityServices
    ) {
      this.callProviderDataService = entityServices.getEntityCollectionService('CallProvider');
      this.callProviderDataEntities$ = this.callProviderDataService.entities$;
    }

    public getCallProviderData() {
      this.callProviderDataService.getAll();
    }
}
