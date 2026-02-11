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

	/** Только текущий и прошлый месяц; если пусто — все */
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
		return filtered.length > 0 ? filtered : list;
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

	private buildFilter(promotion: Promotion): Record<string, unknown> {
		const dateFrom = typeof promotion.dateFrom === 'string' ? new Date(promotion.dateFrom) : promotion.dateFrom;
		const dateTo = typeof promotion.dateTo === 'string' ? new Date(promotion.dateTo) : promotion.dateTo;
		const period = [dateFrom.toISOString(), dateTo.toISOString()] as [string, string];

		const cfg = promotion.settings?.filter;
		if (!cfg) {
			return { period, groupBy: ['CLIENT'] };
		}
		return {
			period,
			groupBy: cfg.groupBy,
			...(cfg.brandIds?.length ? { brandIds: cfg.brandIds } : {}),
			...(cfg.groupIds?.length ? { groupIds: cfg.groupIds } : {}),
			...(cfg.productIds?.length ? { productIds: cfg.productIds } : {}),
			...(cfg.excludeCompanyIds?.length ? { excludeCompanyIds: cfg.excludeCompanyIds } : {}),
			...(cfg.clientIds?.length ? { clientIds: cfg.clientIds } : {}),
			...(cfg.authorIds?.length ? { authorIds: cfg.authorIds } : {}),
			...(cfg.departmentIds?.length ? { departmentIds: cfg.departmentIds } : {}),
			...(cfg.sectionIds?.length ? { sectionIds: cfg.sectionIds } : {}),
		};
	}

	private loadSummaryForPromotion(promotion: Promotion): void {
		const dateFrom = typeof promotion.dateFrom === 'string' ? new Date(promotion.dateFrom) : promotion.dateFrom;
		const dateTo = typeof promotion.dateTo === 'string' ? new Date(promotion.dateTo) : promotion.dateTo;
		if (!dateFrom || !dateTo) {
			this.tableData.set([]);
			return;
		}
		if (!promotion.settings?.filter || !promotion.settings?.mapper) {
			this.tableData.set([]);
			return;
		}

		this.loadingSummary.set(true);
		const filter = this.buildFilter(promotion);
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
