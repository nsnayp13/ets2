/** переписать на Apollo */
import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { UserResponse } from '@ets/types';

@Injectable({
	providedIn: 'root',
})
export class UsersFacadeService {
	public userDataEntities$!: Observable<UserResponse[]>;
	private userDataService: EntityCollectionService<UserResponse>;

	constructor(entityServices: EntityServices) {
		this.userDataService = entityServices.getEntityCollectionService('User');
		this.userDataEntities$ = this.userDataService.entities$;
	}

	public getUsersData() {
		this.userDataService.getAll();
	}
}
