import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import {
	RefundRequestDetailComponent,
	RefundRequestDetailProps,
} from './refund-request-detail.component';

@Component({
	selector: 'ets-refund-detail-page',
	standalone: true,
	imports: [RefundRequestDetailComponent],
	template: `
		<ets-refund-request-detail [componentProps]="componentProps()"></ets-refund-request-detail>
	`,
})
export class RefundDetailPageComponent {
	private readonly route = inject(ActivatedRoute);
	private readonly destroyRef = inject(DestroyRef);

	readonly componentProps = signal<RefundRequestDetailProps>({
		uuid: '',
		mode: 'client',
	});

	constructor() {
		this.route.paramMap
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				map(params => params.get('key')?.trim() ?? ''),
				filter(Boolean),
			)
			.subscribe(key => {
				this.componentProps.set({ uuid: key, mode: 'client' });
			});
	}
}
