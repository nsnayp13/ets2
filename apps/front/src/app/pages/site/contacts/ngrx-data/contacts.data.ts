import { Injectable } from '@angular/core';
import { EntityCollectionServiceBase, EntityCollectionServiceElementsFactory } from '@ngrx/data';
// import { EntityMetadataMap } from '@ngrx/data';
// import { ContactsResponse } from '@ets/types';

interface ContactsResponse {
	[key: string]: any;
}

@Injectable({ providedIn: 'root' })
export class ContactsDataService extends EntityCollectionServiceBase<Partial<ContactsResponse>> {
	constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
		super('Contacts', serviceElementsFactory);
	}
}
