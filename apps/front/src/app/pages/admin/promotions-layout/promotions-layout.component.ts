import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { type SaleSummary } from '@common/back-gql/graphql';
import { PromotionDetailComponent } from '../../../components/admin/promotion-detail/promotion-detail.component';
import type { Promotion } from '../../../components/admin/promotion-detail/promotion.types';
import { getPromotionsConfig } from './promotions-config';
import { promotionMappers } from './promotion-mappers';
import { GET_REALIZATION_SUMMARY } from './promotions-layout.graphql';

interface SummaryResponse {
	summary: SaleSummary[];
}

@Component({
	selector: 'ets-promotions-layout',
	standalone: true,
	imports: [CommonModule, PromotionDetailComponent],
	templateUrl: './promotions-layout.component.html',
	styleUrls: ['./promotions-layout.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromotionsLayoutComponent {
	private readonly apollo = inject(Apollo);

	readonly allPromotions = signal<Promotion[]>(getPromotionsConfig());
	readonly selectedPromotion = signal<Promotion | null>(null);
	readonly tableData = signal<Record<string, unknown>[]>([]);
	readonly loadingSummary = signal<boolean>(false);

	/** Только текущий и прошлый месяц; если пусто — все. Свежие акции (по дате начала) — первые. */
	readonly visiblePromotions = computed(() => {
		const list = this.allPromotions();
		const now = new Date();
		const currentMonth = now.getMonth();
		const currentYear = now.getFullYear();
		const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
		const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

		const filtered = list.filter(p => {
			const d = typeof p.dateFrom === 'string' ? new Date(p.dateFrom) : p.dateFrom;
			const m = d.getMonth();
			const y = d.getFullYear();
			return (m === currentMonth && y === currentYear) || (m === prevMonth && y === prevYear);
		});
		const result = filtered.length > 0 ? filtered : list;
		return [...result].sort((a, b) => {
			const da = typeof a.dateFrom === 'string' ? new Date(a.dateFrom) : a.dateFrom;
			const db = typeof b.dateFrom === 'string' ? new Date(b.dateFrom) : b.dateFrom;
			return db.getTime() - da.getTime();
		});
	});

	constructor() {
		effect(() => {
			const p = this.selectedPromotion();
			if (p) {
				this.loadSummaryForPromotion(p);
			} else {
				this.tableData.set([]);
			}
		});
		const visible = this.visiblePromotions();
		if (visible.length > 0) {
			this.selectedPromotion.set(visible[0]);
		}
	}

	selectPromotion(p: Promotion): void {
		this.selectedPromotion.set(p);
	}

	formatDate(value: Date | string): string {
		if (!value) return '';
		const d = typeof value === 'string' ? new Date(value) : value;
		return d instanceof Date && !isNaN(d.getTime()) ? d.toLocaleDateString() : String(value);
	}

	isFinished(promotion: Promotion): boolean {
		const d = typeof promotion.dateTo === 'string' ? new Date(promotion.dateTo) : promotion.dateTo;
		return d instanceof Date && !isNaN(d.getTime()) && d < new Date();
	}

	private loadSummaryForPromotion(promotion: Promotion): void {
		if (!promotion.settings?.filter || !promotion.settings?.mapper) {
			this.tableData.set([]);
			return;
		}

		const dataPeriod = promotion.settings.dataPeriod;
		const dateFrom = dataPeriod
			? dataPeriod.dateFrom
			: (typeof promotion.dateFrom === 'string' ? new Date(promotion.dateFrom) : promotion.dateFrom);
		const dateTo = dataPeriod
			? dataPeriod.dateTo
			: (typeof promotion.dateTo === 'string' ? new Date(promotion.dateTo) : promotion.dateTo);
		if (!dateFrom || !dateTo) {
			this.tableData.set([]);
			return;
		}

		const period = [dateFrom.toISOString(), dateTo.toISOString()];
		const filter = { ...promotion.settings.filter, period } as Record<string, unknown>;

		this.loadingSummary.set(true);
		const mapperKey = promotion.settings.mapper;

		this.apollo
			.query<SummaryResponse>({
				query: GET_REALIZATION_SUMMARY,
				variables: { filter },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const summary = result.data?.summary ?? [];
					const fn = promotionMappers[mapperKey];
					const rows = fn ? fn(summary) : summary.map(s => ({ authorName: s.author?.shortName, sum: s.sum }));
					this.tableData.set(rows);
					this.loadingSummary.set(false);
				},
				error: () => {
					this.tableData.set([]);
					this.loadingSummary.set(false);
				},
			});
	}
}
