import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import {
	RefundRequestDetailComponent,
	RefundRequestDetailProps,
} from '../../../site-layout/pages/refund-detail-page/refund-request-detail.component';

@Component({
	selector: 'ets-admin-refund-detail-page',
	standalone: true,
	imports: [RouterLink, RefundRequestDetailComponent],
	template: `
		<div class="max-w-7xl mx-auto px-4 pt-4">
			<div class="mb-4">
				<a
					routerLink="/layout/admin/refund-requests"
					queryParamsHandling="merge"
					class="text-sm text-blue-600 hover:underline"
				>
					← К списку возвратов
				</a>
			</div>
			<ets-refund-request-detail [componentProps]="componentProps()"></ets-refund-request-detail>
		</div>
	`,
})
export class AdminRefundDetailPageComponent {
	private readonly route = inject(ActivatedRoute);
	private readonly destroyRef = inject(DestroyRef);

	readonly componentProps = signal<RefundRequestDetailProps>({
		uuid: '',
		mode: 'manager',
	});

	constructor() {
		this.route.paramMap
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				map(params => params.get('uuid')?.trim() ?? ''),
				filter(Boolean),
			)
			.subscribe(uuid => {
				this.componentProps.set({ uuid, mode: 'manager' });
			});
	}
}
