import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';

import { PopupDynamicLayoutService } from './popup-dynamic-layout.service';

@Component({
	selector: 'lib-popup-dynamic-layout',
	imports: [],
	template: '<ng-template #popupVcr></ng-template>',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { ngSkipHydration: 'true' },
	standalone: true,
})
export class PopupDynamicLayoutComponent implements AfterViewInit {
	@ViewChild('popupVcr', { read: ViewContainerRef, static: false }) popupVcr!: ViewContainerRef;

	constructor(private popupService: PopupDynamicLayoutService) {}

	ngAfterViewInit() {
		this.popupService.setPopupVcr(this.popupVcr);
	}
}
