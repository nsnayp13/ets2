/** переписать на Apollo */
import { Injectable } from '@angular/core';
import { EntityCollectionServiceBase, EntityCollectionServiceElementsFactory } from '@ngrx/data';

@Injectable({ providedIn: 'root' })
export class BusinessActivityDataService extends EntityCollectionServiceBase<any> {
	constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
		super('BusinessActivity', serviceElementsFactory);
	}
}
