import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '@environments/environment';
import { ReportOffersOurRow } from './report-offers-our.model';

@Injectable({ providedIn: 'root' })
export class OfferStockFacadeService {
	private readonly url = `${environment.apiUrl}/product/reportOfferStock`;
	private readonly reportOfferStock$ = new BehaviorSubject<ReportOffersOurRow[] | null>(null);

	constructor(private http: HttpClient) {}

	get data$(): Observable<ReportOffersOurRow[] | null> {
		return this.reportOfferStock$.asObservable();
	}

	load(): void {
		this.http
			.get<ReportOffersOurRow[]>(this.url)
			.pipe(tap(data => this.reportOfferStock$.next(data)))
			.subscribe();
	}
}
