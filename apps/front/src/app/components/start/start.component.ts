import {
	AfterViewInit,
	Component,
	ComponentFactoryResolver,
	Inject,
	OnInit,
	PLATFORM_ID,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { LocalStorageService } from '@app/core/services/local-storage.service';

@Component({
	selector: 'app-start',
	imports: [CommonModule],
	templateUrl: './start.component.html',
	styleUrl: './start.component.css',
})
export class StartComponent implements AfterViewInit, OnInit {
	@ViewChild('table', { read: ViewContainerRef }) table!: ViewContainerRef;

	isBrowser: boolean | undefined;
	isServer: boolean | undefined;

	constructor(
		private componentFactoryResolver: ComponentFactoryResolver,
		@Inject(PLATFORM_ID) platformId: any,
		private readonly localStorageService: LocalStorageService,
	) {
		this.isBrowser = isPlatformBrowser(platformId);

		console.log("getItem('user') start", this.localStorageService.getItem('user'));
	}

	ngOnInit() {
		console.log('isBrowser', this.isBrowser);
	}

	ngAfterViewInit() {
		if (this.isBrowser) {
			this.loadTableUserExt();
		}
	}

	async loadTableUserExt() {
		const dynamicImportUserExt = await import('../user-ext/user-ext.component');

		const userExtComponent = this.componentFactoryResolver.resolveComponentFactory(
			dynamicImportUserExt.UserExtComponent,
		);

		this.table?.clear();
		const userExtComponentRef = this.table?.createComponent(userExtComponent);
	}
}
