import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	ComponentFactoryResolver,
	CUSTOM_ELEMENTS_SCHEMA,
	OnInit,
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { UserExtResponse } from '@ets/types';
import { Observable } from 'rxjs';
import { LazyLoadingScriptService } from './lazy-loading-scripts.service';
import { SwUpdate } from '@angular/service-worker';
import {
  HeadlineComponent
} from 'lib/ui-lib/src/lib/components/typography/headline/headline.component';
import { UserExtFacade } from '@app/pages/admin/user-ext/user-ext-facade';
import { DxInstancesUserExtFacadeService } from '@app/pages/admin/user-ext/dx-instances-user-ext-facade.service';

@Component({
	selector: 'app-user-ext',
	imports: [AsyncPipe, HeadlineComponent, HeadlineComponent],
	templateUrl: './user-ext.component.html',
	styleUrl: './user-ext.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { ngSkipHydration: 'true' },
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class UserExtComponent implements OnInit, AfterViewInit {
	value: any = null;
	public userExtData: Observable<UserExtResponse[]> | undefined;

	constructor(
		private userExtFacade: UserExtFacade,
		private componentFactoryResolver: ComponentFactoryResolver,
		private lazyLoadScriptService: LazyLoadingScriptService,

		private dxInstancesUserExtFacade: DxInstancesUserExtFacadeService,

		private swUpdate: SwUpdate,
	) {
		if (this.swUpdate.isEnabled) {
			this.swUpdate.versionUpdates.subscribe(() => {
				// console.log('Доступна новая версия приложения. Обновить?');
			});
		}
	}

	ngOnInit() {
		this.userExtData = this.userExtFacade.userExt$;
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
			this.dxInstancesUserExtFacade.configureGrid($event, this.userExtData);
		}, 100);
	}
}
