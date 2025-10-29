import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
	selector: 'ets-iframe-popup',
	standalone: true,
	template: `
		<div class="w-full h-full">
			<iframe [src]="sanitizedUrl" class="w-full h-full border-0" allowfullscreen></iframe>
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IframePopupComponent implements OnInit {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	componentProps: any = {};
	url = '';
	sanitizedUrl: SafeResourceUrl = '';

	constructor(private sanitizer: DomSanitizer) {}

	ngOnInit(): void {
		if (this.componentProps?.url) {
			this.url = this.componentProps.url;
			this.sanitizedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.url);
		}
	}
}
