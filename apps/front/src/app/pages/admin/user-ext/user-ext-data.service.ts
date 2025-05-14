/** переписать на Apollo */
import { Injectable } from '@angular/core';
import { EntityCollectionServiceBase, EntityCollectionServiceElementsFactory } from '@ngrx/data';
import { UserExtResponse } from '@ets/types';

@Injectable({ providedIn: 'root' })
export class UserExtDataService extends EntityCollectionServiceBase<UserExtResponse> {
	constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
		super('UserExt', serviceElementsFactory);
	}
}
