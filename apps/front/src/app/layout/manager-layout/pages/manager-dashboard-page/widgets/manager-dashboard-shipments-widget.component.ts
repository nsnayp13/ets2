import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { SkeletonModule } from 'primeng/skeleton';

import { Period, type RealizationOutput } from '@common/back-gql/graphql';

import type { WidgetState } from '../manager-dashboard.models';
import { MANAGER_DASHBOARD_SHIPMENTS_QUERY } from '../manager-dashboard-widgets.query';
import { buildShipmentsByClient, buildShipmentsByDoc, formatRub } from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

type ShipmentsMode = 'by-client' | 'by-doc';

type ShipmentsData = {
	realizations: RealizationOutput[];
};

@Component({
	selector: 'ets-manager-dashboard-shipments-widget',
	standalone: true,
	imports: [CommonModule, SkeletonModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-shipments-widget.component.html',
	styleUrl: './manager-dashboard-shipments-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardShipmentsWidgetComponent {
	private readonly apollo = inject(Apollo);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly canShowAbsoluteSums = input(false);
	readonly refreshToken = input(0);

	readonly mode = signal<ShipmentsMode>('by-client');
	readonly modeOptions: ShipmentsMode[] = ['by-client', 'by-doc'];
	readonly state = signal<WidgetState<ShipmentsData>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly total = computed(() =>
		(this.state().data?.realizations ?? []).reduce((acc, row) => acc + (Number(row.debit) || 0), 0),
	);

	readonly byClient = computed(() => buildShipmentsByClient(this.state().data?.realizations ?? []));
	readonly byDoc = computed(() => buildShipmentsByDoc(this.state().data?.realizations ?? []));

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<{ realizations: RealizationOutput[] }>({
					query: MANAGER_DASHBOARD_SHIPMENTS_QUERY,
					variables: { filter: { authorIds: [userId], periodType: Period.Today } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: null,
							data: { realizations: response.data?.realizations ?? [] },
						});
					},
					error: (error: { message?: string }) => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: error.message ?? 'Failed to load shipments.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	protected readonly formatRub = formatRub;

	setMode(mode: ShipmentsMode): void {
		this.mode.set(mode);
	}
}
