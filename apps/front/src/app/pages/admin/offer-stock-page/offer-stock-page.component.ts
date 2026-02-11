import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OfferStockFacadeService } from './offer-stock-facade.service';
import { DxInstancesOfferStockFacadeService } from './dx-instances-offer-stock-facade.service';
import type { ReportOffersOurRow } from './report-offers-our.model';
import { DxDataGridComponent } from '@ui/components/dx-datagrid';

@Component({
	selector: 'ets-offer-stock-page',
	imports: [DxDataGridComponent], 
	templateUrl: './offer-stock-page.component.html',
	styleUrl: './offer-stock-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OfferStockPageComponent implements OnInit {
	data$: Observable<ReportOffersOurRow[] | null> | undefined;

	private offerStockFacade = inject(OfferStockFacadeService);
	private dxInstancesOfferStockFacade = inject(DxInstancesOfferStockFacadeService);

	ngOnInit() {
		this.data$ = this.offerStockFacade.data$;
		this.offerStockFacade.load();
	}

	refresh() {
		this.offerStockFacade.load();
	}

	dgInstance($event: unknown) {
		const data$ = this.data$;
		if (!data$) return;
		setTimeout(() => {
			this.dxInstancesOfferStockFacade.configureGrid($event, data$);
		}, 100);
	}
}
