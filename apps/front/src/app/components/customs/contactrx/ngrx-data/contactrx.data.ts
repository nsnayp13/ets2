import { Injectable } from '@angular/core';
import { EntityCollectionServiceBase, EntityCollectionServiceElementsFactory } from '@ngrx/data';
// import { EntityMetadataMap } from '@ngrx/data';
// import { ContactrxResponse } from '@ets/types';

interface ContactrxResponse {
	[key: string]: any;
}

@Injectable({ providedIn: 'root' })
export class ContactrxDataService extends EntityCollectionServiceBase<Partial<ContactrxResponse>> {
	constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
		super('Contactrx', serviceElementsFactory);
	}
}
