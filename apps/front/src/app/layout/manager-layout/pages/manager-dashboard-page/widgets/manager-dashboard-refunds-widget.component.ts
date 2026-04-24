import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';

import type {
	ManagerDashboardRefundRow,
	ManagerDashboardRefundsQueryData,
	WidgetState,
} from '../manager-dashboard.models';
import { MANAGER_DASHBOARD_REFUNDS_QUERY } from '../manager-dashboard-widgets.query';
import { formatDateShortTime, formatRub } from '../manager-dashboard.utils';
import { ManagerDashboardWidgetFrameComponent } from './manager-dashboard-widget-frame.component';

type RefundsMode = 'all' | 'active' | 'chat' | 'quality';

function ninetyDaysAgoIso(): string {
	const date = new Date();
	date.setDate(date.getDate() - 90);
	date.setHours(0, 0, 0, 0);
	return date.toISOString();
}

function nowIso(): string {
	return new Date().toISOString();
}

function normalize(value: string | null | undefined, fallback = '—'): string {
	const text = value?.trim();
	return text ? text : fallback;
}

function lower(value: string | null | undefined): string {
	return (value ?? '').trim().toLowerCase();
}

function isClosedRefund(row: ManagerDashboardRefundRow): boolean {
	if (row.isDraft) return false;
	const status = lower(row.status?.name);
	return (
		status.includes('закры') ||
		status.includes('заверш') ||
		status.includes('отмен') ||
		status.includes('выдан') ||
		status.includes('исполн') ||
		status.includes('completed') ||
		status.includes('cancel')
	);
}

function isActiveRefund(row: ManagerDashboardRefundRow): boolean {
	return !isClosedRefund(row);
}

function isQualityRefund(row: ManagerDashboardRefundRow): boolean {
	return lower(row.reason?.name).includes('качеств') || lower(row.reason?.name).includes('quality');
}

function managerTouchesRefund(row: ManagerDashboardRefundRow, userId: number): boolean {
	return row.responsible?.id === userId || row.realizationAuthor?.id === userId;
}

function urgencyScore(row: ManagerDashboardRefundRow): number {
	const createdAt = row.dateCreate ? new Date(row.dateCreate).getTime() : 0;
	const recencyPoints = Number.isFinite(createdAt) ? createdAt / 1_000_000_000 : 0;
	return (
		(row.hasUnreadCustomerChat ? 1_000_000 : 0) +
		(isActiveRefund(row) ? 100_000 : 0) +
		(isQualityRefund(row) ? 10_000 : 0) +
		recencyPoints
	);
}

function statusLabel(row: ManagerDashboardRefundRow): string {
	if (row.hasUnreadCustomerChat) return 'Есть чат';
	if (row.isDraft) return 'Черновик';
	if (isClosedRefund(row)) return 'Закрыт';
	return 'В работе';
}

function statusSeverity(
	row: ManagerDashboardRefundRow,
): 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
	if (row.hasUnreadCustomerChat) return 'danger';
	if (row.isDraft) return 'secondary';
	if (isClosedRefund(row)) return 'success';
	return 'warn';
}

@Component({
	selector: 'ets-manager-dashboard-refunds-widget',
	standalone: true,
	imports: [CommonModule, SkeletonModule, TagModule, ManagerDashboardWidgetFrameComponent],
	templateUrl: './manager-dashboard-refunds-widget.component.html',
	styleUrl: './manager-dashboard-refunds-widget.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardRefundsWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly router = inject(Router);
	private requestId = 0;

	readonly userId = input.required<number>();
	readonly refreshToken = input(0);
	readonly canShowAbsoluteSums = input(false);

	readonly mode = signal<RefundsMode>('active');
	readonly modeOptions: RefundsMode[] = ['all', 'active', 'chat', 'quality'];
	readonly state = signal<WidgetState<ManagerDashboardRefundRow[]>>({
		loading: true,
		error: null,
		data: null,
	});

	readonly rows = computed(() => {
		const allRows = this.state().data ?? [];
		switch (this.mode()) {
			case 'chat':
				return allRows.filter(row => row.hasUnreadCustomerChat);
			case 'quality':
				return allRows.filter(isQualityRefund);
			case 'active':
				return allRows.filter(isActiveRefund);
			default:
				return allRows;
		}
	});

	readonly totals = computed(() => {
		const source = this.state().data ?? [];
		return {
			total: source.length,
			active: source.filter(isActiveRefund).length,
			chat: source.filter(row => row.hasUnreadCustomerChat).length,
			sum: source.reduce((acc, row) => acc + (Number(row.sumTotal) || 0), 0),
		};
	});

	constructor() {
		effect(onCleanup => {
			const userId = this.userId();
			this.refreshToken();
			const requestId = ++this.requestId;
			this.state.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<ManagerDashboardRefundsQueryData>({
					query: MANAGER_DASHBOARD_REFUNDS_QUERY,
					variables: {
						filter: {
							dateCreate: [ninetyDaysAgoIso(), nowIso()],
						},
					},
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (requestId !== this.requestId) return;
						const rows = (response.data?.refundRequests ?? [])
							.filter(row => managerTouchesRefund(row, userId))
							.sort((a, b) => urgencyScore(b) - urgencyScore(a));
						this.state.set({ loading: false, error: null, data: rows });
					},
					error: (error: { message?: string }) => {
						if (requestId !== this.requestId) return;
						this.state.set({
							loading: false,
							error: error.message ?? 'Не удалось загрузить возвраты.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	openRefundsPage(): void {
		void this.router.navigate(['/layout/admin/refund-requests']);
	}

	rowTitle(row: ManagerDashboardRefundRow): string {
		const contractor = row.contractor?.title?.trim();
		if (contractor) return contractor;
		if (row.documentNumber?.trim()) return `Документ ${row.documentNumber}`;
		return `Возврат #${row.id}`;
	}

	rowMeta(row: ManagerDashboardRefundRow): string {
		const parts = [
			row.documentNumber?.trim() ? `№${row.documentNumber}` : '',
			normalize(row.reason?.name, ''),
			row.dateCreate ? formatDateShortTime(row.dateCreate) : '',
		].filter(Boolean);
		return parts.join(' · ') || 'Без деталей';
	}

	protected readonly formatRub = formatRub;
	protected readonly isQualityRefund = isQualityRefund;
	protected readonly statusLabel = statusLabel;
	protected readonly statusSeverity = statusSeverity;

	setMode(mode: RefundsMode): void {
		this.mode.set(mode);
	}
}
