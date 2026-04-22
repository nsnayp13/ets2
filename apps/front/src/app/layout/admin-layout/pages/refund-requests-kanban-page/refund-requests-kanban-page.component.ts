import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { forkJoin } from 'rxjs';
import { DatePicker } from 'primeng/datepicker';
import { Button } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import type { Query } from '@common/back-gql/graphql';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { GET_REFUND_REQUEST_STATUSES } from '../../../site-layout/graphql/refund-request-statuses.query';
import {
	ADMIN_REFUND_REQUESTS,
	AdminRefundRequestRow,
	AdminRefundRequestsQueryResult,
} from '../refund-requests-page/refund-requests-page.graphql';
import { RefundRequestDetailComponent } from '../../../site-layout/pages/refund-detail-page/refund-request-detail.component';

const ADMIN_REFUND_REQUEST_STATUS_IDS = [2, 4, 8];

const NO_STATUS_KEY = -999;

function statusIdNum(row: AdminRefundRequestRow): number | null {
	const raw = row.status?.id;
	if (raw == null) return null;
	const n = typeof raw === 'number' ? raw : Number(raw);
	return Number.isFinite(n) ? n : null;
}

function compareByDateCreateDesc(a: AdminRefundRequestRow, b: AdminRefundRequestRow): number {
	const ta = a.dateCreate ? new Date(a.dateCreate).getTime() : 0;
	const tb = b.dateCreate ? new Date(b.dateCreate).getTime() : 0;
	return tb - ta;
}

@Component({
	selector: 'ets-refund-requests-kanban-page',
	standalone: true,
	imports: [CommonModule, FormsModule, DatePicker, Button, TooltipModule],
	templateUrl: './refund-requests-kanban-page.component.html',
	styleUrl: './refund-requests-kanban-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundRequestsKanbanPageComponent {
	private readonly apollo = inject(Apollo);
	private readonly popupDynamicLayout = inject(PopupDynamicLayoutService);

	readonly loading = signal(false);
	readonly error = signal<string | null>(null);
	readonly rows = signal<AdminRefundRequestRow[]>([]);
	readonly statusDictionary = signal<{ id: number; name: string }[]>([]);

	/** Период выбора дат (PrimeNG range). */
	selectedRange = signal<Date[] | null>(null);

	readonly columnsWithItems = computed(() => {
		const dict = this.statusDictionary();
		const list = this.rows();
		const dictIds = new Set(dict.map(d => d.id));
		const byId = new Map<number, AdminRefundRequestRow[]>();

		for (const row of list) {
			const sid = statusIdNum(row);
			const key = sid != null && dictIds.has(sid) ? sid : NO_STATUS_KEY;
			const arr = byId.get(key);
			if (arr) arr.push(row);
			else byId.set(key, [row]);
		}

		const columns = dict.map(s => {
			const items = [...(byId.get(s.id) ?? [])].sort(compareByDateCreateDesc);
			let sumTotal = 0;
			for (const r of items) {
				const v = Number(r.sumTotal);
				if (Number.isFinite(v)) sumTotal += v;
			}
			return { id: s.id, title: s.name, items, sumTotal };
		});

		const unassigned = byId.get(NO_STATUS_KEY) ?? [];
		if (unassigned.length) {
			const items = [...unassigned].sort(compareByDateCreateDesc);
			let sumTotal = 0;
			for (const r of items) {
				const v = Number(r.sumTotal);
				if (Number.isFinite(v)) sumTotal += v;
			}
			columns.push({
				id: NO_STATUS_KEY,
				title: 'Без статуса / вне справочника',
				items,
				sumTotal,
			});
		}

		return { columns };
	});

	readonly gridTemplate = computed(() => {
		const n = Math.max(1, this.columnsWithItems().columns.length);
		return `repeat(${n}, minmax(0, 1fr))`;
	});

	constructor() {
		this.selectedRange.set(this.getDefaultPeriod());
		this.loadStatusesAndData();
	}

	getDefaultPeriod(): [Date, Date] {
		const now = new Date();
		const from = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0);
		const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
		return [from, to];
	}

	formatSum(n: number): string {
		return n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}

	onPeriodChange(range: Date[] | null | undefined): void {
		this.selectedRange.set(range?.length ? range : null);
		if (!range || range.length < 2 || !range[0] || !range[1]) return;
		this.loadData([range[0], range[1]]);
	}

	resetDefaultPeriod(): void {
		this.selectedRange.set(this.getDefaultPeriod());
		this.loadData(this.getDefaultPeriod());
	}

	refresh(): void {
		const r = this.selectedRange();
		this.loadData(r?.length === 2 && r[0] && r[1] ? [r[0], r[1]] : this.getDefaultPeriod());
	}

	private loadStatusesAndData(): void {
		this.loading.set(true);
		this.apollo
			.query<Pick<Query, 'refundRequestStatuses'>>({
				query: GET_REFUND_REQUEST_STATUSES,
				fetchPolicy: 'cache-first',
			})
			.subscribe({
				next: res => {
					const list = [...(res.data?.refundRequestStatuses ?? [])].sort(
						(a, b) => a.id - b.id,
					);
					this.statusDictionary.set(list.map(s => ({ id: s.id, name: s.name })));
					const range = this.selectedRange();
					this.loadData(
						range?.length === 2 && range[0] && range[1]
							? [range[0], range[1]]
							: this.getDefaultPeriod(),
					);
				},
				error: () => {
					this.statusDictionary.set([]);
					this.error.set('Не удалось загрузить справочник статусов');
					this.loading.set(false);
				},
			});
	}

	private loadData(period: [Date, Date]): void {
		this.loading.set(true);
		this.error.set(null);
		const periodVariables = {
			filter: {
				dateCreate: [period[0].toISOString(), period[1].toISOString()],
			},
		};
		const statusVariables = {
			filter: {
				statusIds: ADMIN_REFUND_REQUEST_STATUS_IDS,
			},
		};
		forkJoin({
			periodRows: this.apollo.query<AdminRefundRequestsQueryResult>({
				query: ADMIN_REFUND_REQUESTS,
				variables: periodVariables,
				fetchPolicy: 'network-only',
			}),
			statusRows: this.apollo.query<AdminRefundRequestsQueryResult>({
				query: ADMIN_REFUND_REQUESTS,
				variables: statusVariables,
				fetchPolicy: 'network-only',
			}),
		}).subscribe({
			next: ({ periodRows, statusRows }) => {
				const merged = [
					...(periodRows.data?.refundRequests ?? []),
					...(statusRows.data?.refundRequests ?? []),
				];
				const unique = Array.from(
					new Map(
						merged.map(row => [row.id, row] satisfies [number, AdminRefundRequestRow]),
					).values(),
				);
				this.rows.set(unique);
				this.loading.set(false);
			},
			error: () => {
				this.rows.set([]);
				this.error.set('Ошибка загрузки возвратов');
				this.loading.set(false);
			},
		});
	}

	openRefund(row: AdminRefundRequestRow): void {
		const key = row.uuid ? String(row.uuid) : null;
		if (!key) return;
		this.popupDynamicLayout.addPopup(
			RefundRequestDetailComponent,
			{
				title: `Возврат #${row.id ?? ''}`,
				hideOnOutsideClick: false,
				resizeEnabled: true,
				width: '1100px',
				height: '90vh',
			},
			{ uuid: String(key), mode: 'manager' },
		);
	}
}
