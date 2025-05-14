/** переписать на Apollo */
import { Injectable } from '@angular/core';
import { EntityCollectionServiceBase, EntityCollectionServiceElementsFactory } from '@ngrx/data';
import { IUser } from '../../pages/auth/models/user';

@Injectable({
	providedIn: 'root',
})
export class ProfileService extends EntityCollectionServiceBase<IUser> {
	constructor(serviceElementsFactory: EntityCollectionServiceElementsFactory) {
		super('Profile', serviceElementsFactory);
	}
}
