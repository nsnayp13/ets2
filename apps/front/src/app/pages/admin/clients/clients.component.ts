import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	OnInit,
} from '@angular/core';
import { Observable } from 'rxjs';
import { ClientsFacade } from '@app/pages/admin/clients/clients-facade';
import { ClientResponsibleReportResponseDto } from '../../../../../../common/back/models/app/models/client-responsible-report-response-dto';
import { DxInstancesClientsFacadeService } from '@app/pages/admin/clients/dx-instances-clients-facade.service';
import { AsyncPipe, NgIf } from '@angular/common';
import { LazyLoadingScriptService } from '@app/pages/user-ext/lazy-loading-scripts.service';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { ImgComponent } from '@ui/components/img/img.component';

@Component({
	selector: 'ets-clients',
	imports: [AsyncPipe, NgIf, TextComponent, ImgComponent],
	templateUrl: './clients.component.html',
	styleUrl: './clients.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { ngSkipHydration: 'true' },
	standalone: true,
})
export class ClientsComponent implements OnInit, AfterViewInit {
	public clients: Observable<ClientResponsibleReportResponseDto[]> | undefined;
	public clientsData: Observable<ClientResponsibleReportResponseDto[]> | undefined;

	constructor(
		private clientsFacade: ClientsFacade,
		private lazyLoadScriptService: LazyLoadingScriptService,
		private dxInstancesClientsFacade: DxInstancesClientsFacadeService,
	) {}

	ngOnInit() {
		this.clientsData = this.clientsFacade.clients$;
	}

	ngAfterViewInit() {
		this.lazyLoadScriptService
			.loadScript('./assets/web-components/dev-extreme/browser/main.js')
			.subscribe();
		this.lazyLoadScriptService
			.loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
			.subscribe();
	}

	dgInstance($event: any) {
		setTimeout(() => {
			this.dxInstancesClientsFacade.configureGrid($event, this.clientsData);
		}, 100);
	}

	sbInstance($event: any) {
		setTimeout(() => {
			this.dxInstancesClientsFacade.configureSelectBox($event);
		});
	}
}
