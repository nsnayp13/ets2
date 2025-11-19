import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	OnInit,
	inject,
} from '@angular/core';
import { Observable } from 'rxjs';
import { ClientsFacade } from './clients-facade';
import { ClientResponsibleReportResponseDto } from '@common/back/models/app/models/client-responsible-report-response-dto';
import { DxInstancesClientsFacadeService } from './dx-instances-clients-facade.service';
import { AsyncPipe, NgIf } from '@angular/common';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { ImgComponent } from '@ui/components/img/img.component';
import { LazyLoadingScriptService } from '../user-ext/lazy-loading-scripts.service';

@Component({
	selector: 'ets-clients',
	imports: [AsyncPipe, NgIf, TextComponent, ImgComponent],
	templateUrl: './clients.component.html',
	styleUrl: './clients.component.css',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { ngSkipHydration: 'true' },
	standalone: true,
})
export class ClientsComponent implements OnInit, AfterViewInit {
	public clients: Observable<ClientResponsibleReportResponseDto[]> | undefined;
	public clientsData: Observable<ClientResponsibleReportResponseDto[]> | undefined;

	private clientsFacade = inject(ClientsFacade);
	private lazyLoadScriptService = inject(LazyLoadingScriptService);
	private dxInstancesClientsFacade = inject(DxInstancesClientsFacadeService);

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
	// eslint-disable-next-line
	dgInstance($event: any) {
		setTimeout(() => {
			this.dxInstancesClientsFacade.configureGrid($event, this.clientsData);
		}, 100);
	}

	// eslint-disable-next-line
	sbInstance($event: any) {
		setTimeout(() => {
			this.dxInstancesClientsFacade.configureSelectBox($event);
		});
	}
}
