import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';

@Injectable({
	providedIn: 'root',
})
export class BusinessActivityFacade {
	/** Управление потом данных из кеша */
	private businessActivityDataService: EntityCollectionService<any>;
	/** Данные из кеша */
	public businessActivity$: Observable<any[]>;

	constructor(entityServices: EntityServices) {
		this.businessActivityDataService =
			entityServices.getEntityCollectionService('BusinessActivity');
		this.businessActivity$ = this.businessActivityDataService.entities$;

		/** Устанавливаем начальные значения */
		this.getClientsByDate(this.getCurrentMonth().detail);
	}

	updateClient(key: number, data: Partial<any>): void {
		const businessActivityUpdate = { id: key, ...data };
		this.businessActivityDataService.update(businessActivityUpdate);
	}

	getCurrentMonth() {
		const now = new Date();
		const year = now.getFullYear();
		const month = (now.getMonth() + 1).toString().padStart(2, '0');
		return {
			detail: `${year}-${month}-01`,
		};
	}

	getClientsByDate(date: string) {
		this.businessActivityDataService.clearCache();
		this.businessActivityDataService.getWithQuery({ period: date }).subscribe();
	}
}
