import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
// import { ContactrxResponse } from '@ets/types'; // Добавить тип

interface ContactrxResponse {
	[key: string]: any;
}

@Injectable({
	providedIn: 'root',
})
export class ContactrxFacade {
	public contactrxDataEntities$!: Observable<Partial<ContactrxResponse[]>>;
	private contactrxDataService: EntityCollectionService<Partial<ContactrxResponse>>;

	constructor(entityServices: EntityServices) {
		this.contactrxDataService = entityServices.getEntityCollectionService('Contactrx');
		this.contactrxDataEntities$ = this.contactrxDataService.entities$;
	}

	public getContactrxData() {
		this.contactrxDataService.getAll();

		console.log('this.contactrxDataService', this.contactrxDataService);
		console.log('this.contactrxDataEntities$', this.contactrxDataEntities$);
	}

	// Добавить тип
	// public add(entity: any) {
	//   this.contactrxDataService.add(entity);
	// }
}
