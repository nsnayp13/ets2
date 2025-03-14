import {
	AfterViewInit,
	Component,
	ComponentFactoryResolver,
	Inject,
	PLATFORM_ID,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { LocalStorageService } from '@app/core/services/local-storage.service';
import { UntilDestroy } from '@ngneat/until-destroy';
import { Router } from '@angular/router';
import { ImgComponent } from '@ui/components/img/img.component';

@UntilDestroy()
@Component({
	selector: 'app-start',
	imports: [CommonModule, ImgComponent],
	templateUrl: './start.component.html',
	styleUrl: './start.component.css',
})
export class StartComponent implements AfterViewInit {
	@ViewChild('table', { read: ViewContainerRef }) table!: ViewContainerRef;
	isBrowser: boolean | undefined;
	public loading = false;

	constructor(
		private componentFactoryResolver: ComponentFactoryResolver,
		@Inject(PLATFORM_ID) platformId: any,
		private readonly localStorageService: LocalStorageService,
		private readonly router: Router,
	) {
		this.isBrowser = isPlatformBrowser(platformId);

		this.loading = true;
	}

	ngAfterViewInit() {
		if (this.isBrowser) {
			this.loadTableUserExt();
		}
	}

	async loadTableUserExt() {
		// const dynamicImportUserExt = await import('../../admin/user-ext/user-ext.component.ts');
		const dynamicImportUserExt = await import('../../admin/user-ext/user-ext.component');

		const userExtComponent = this.componentFactoryResolver.resolveComponentFactory(
			dynamicImportUserExt.UserExtComponent,
		);

		this.table?.clear();
		const userExtComponentRef = this.table?.createComponent(userExtComponent);
	}
}
