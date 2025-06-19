/** переписать на Apollo */
import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { EntityCollectionService, EntityServices } from '@ngrx/data';
import moment from 'moment';
import { ClientResponsibleReportResponseDto } from '@common/back/models/app/models/client-responsible-report-response-dto';

@Injectable({
	providedIn: 'root',
})
export class BusinessActivityFacade {
	/** Управление потоком данных из кеша */
	private businessActivityDataService: EntityCollectionService<ClientResponsibleReportResponseDto>;
	/** Данные из кеша */
	public businessActivity$: Observable<ClientResponsibleReportResponseDto[]>;

	constructor(entityServices: EntityServices) {
		this.businessActivityDataService =
			entityServices.getEntityCollectionService('BusinessActivity');
		this.businessActivity$ = this.businessActivityDataService.entities$;

		/** Устанавливаем начальные значения */
		this.getClientsByDate(this.getCurrentMonth().detail);
	}

	updateClient(key: number, data: Partial<ClientResponsibleReportResponseDto>): void {
		const businessActivityUpdate = { id: key, ...data };
		this.businessActivityDataService.update(businessActivityUpdate);
	}

	getCurrentMonth() {
		const now = new Date();
		const year = now.getFullYear();
		const monthName = now.toLocaleString('ru-RU', { month: 'long' }); // Полное название месяца (March)

		return {
			detail: `${monthName} ${year}`, // "March 2025"
		};
	}

	formatDate(date: string) {
		return moment(date, 'MMMM YYYY').format('YYYY-MM-DD');
	}

	getClientsByDate(date: string) {
		this.businessActivityDataService.clearCache();
		this.businessActivityDataService
			.getWithQuery({ period: this.formatDate(date) })
			.subscribe();
	}
}
