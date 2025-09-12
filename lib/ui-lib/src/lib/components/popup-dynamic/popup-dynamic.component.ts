import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	EventEmitter,
	Output,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';

import { LazyLoadingScriptService } from '@shared/services/lazy-loading-scripts.service';

@Component({
	selector: 'lib-popup-dynamic',
	imports: [],
	templateUrl: './popup-dynamic.component.html',
	styleUrl: './popup-dynamic.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { ngSkipHydration: 'true' },
	standalone: true,
})
export class PopupDynamicComponent implements AfterViewInit {
	@ViewChild('popupContent', { read: ViewContainerRef }) popupContent!: ViewContainerRef;
	dxPopupInstance!: any;
	@Output() viewInitialized = new EventEmitter<void>();

	constructor(private lazyLoadScriptService: LazyLoadingScriptService) {}

	ngAfterViewInit() {
		this.lazyLoadScriptService
			.loadScript('./assets/web-components/dev-extreme/browser/main.js')
			.subscribe();
		this.lazyLoadScriptService
			.loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
			.subscribe();
		this.viewInitialized.emit();
	}

	popupInstance($event: any) {
		this.dxPopupInstance = $event.detail.component;
	}
}
