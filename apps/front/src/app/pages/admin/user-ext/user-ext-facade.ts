/** переписать на Apollo */
import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import { CallProviderResponse, ChangeData, UserExtResponse, UserResponse } from '@ets/types';
import { CallProviderFacadeService } from '../../../core/facades/call-provider-facade.service';
import { UsersFacadeService } from '../../../core/facades/users-facade.service';

@Injectable({
	providedIn: 'root',
})
export class UserExtFacade {
	private userExtDataService: EntityCollectionService<UserExtResponse>;
	/**
	 * Для работы с потоком локального кэша
	 */
	public userExt$: Observable<UserExtResponse[]>;

	private userExtUpdate: UserExtResponse | undefined;
	private userExtOld: UserExtResponse | undefined;

	private userExtLastId: number | undefined;
	private userExtAdd: UserExtResponse | undefined;

	public userData$!: Observable<UserResponse[]>;
	public callProviderData$!: Observable<CallProviderResponse[]>;

	public loading$: Observable<boolean> | undefined;
	private isLoading: boolean | undefined;
	private editRowKey: null | undefined;

	constructor(
		private entityServices: EntityServices,
		private callProviderFacade: CallProviderFacadeService,
		private usersServiceFacade: UsersFacadeService,
	) {
		this.userExtDataService = entityServices.getEntityCollectionService('UserExt');
		this.userExt$ = this.userExtDataService.entities$;
		this.userExtDataService.getAll();

		this.userData$ = this.usersServiceFacade.userDataEntities$;
		this.usersServiceFacade.getUsersData();

		this.callProviderData$ = this.callProviderFacade.callProviderDataEntities$;
		this.callProviderFacade.getCallProviderData();

		this.loading$ = this.userExtDataService.loading$;
	}

	public onSaving(e: any) {
		const change: ChangeData = e.changes[0];
		if (change) {
			e.cancel = true;
			e.promise = this.processSaving(change);
		}
	}

	private addUser(newUserExt: UserExtResponse) {
		this.userExt$.subscribe(userExtData => {
			this.userExtLastId = Math.max(...userExtData.map((ue: UserExtResponse) => ue.id!)) + 1;
		});

		this.userExtAdd = Object.assign({}, newUserExt, { id: this.userExtLastId });
		this.userExtDataService.add(this.userExtAdd);
	}

	private updateUser(id: number, userExt: UserExtResponse) {
		this.userExt$.subscribe(userExtData => {
			this.userExtOld = userExtData.find((ue: UserExtResponse) => ue.id === id);
		});

		this.userExtUpdate = Object.assign({}, this.userExtOld, userExt);
		this.userExtDataService.update(this.userExtUpdate);
	}

	private deleteUser(id: number) {
		this.userExtDataService.delete(id);
	}

	private async processSaving(change: ChangeData) {
		this.isLoading = true;

		try {
			if (change.type == 'insert') {
				if (change.data) {
					this.addUser(change.data);
				}
			}
			if (change.type == 'remove') {
				this.deleteUser(change.key.id);
			}
			if (change.type == 'update') {
				if (change.data) {
					this.updateUser(change.key.id, change.data);
				}
			}

			this.editRowKey = null;
		} finally {
			this.isLoading = false;
		}
	}
}
