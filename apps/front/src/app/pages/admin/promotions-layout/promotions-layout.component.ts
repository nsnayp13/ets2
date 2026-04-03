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
import type { Promotion, PromotionDataSettings } from '../../../components/admin/promotion-detail/promotion.types';
import { getPromotionsConfig } from './promotions-config';
import { promotionMappers } from './promotion-mappers';
import { GET_CLIENTS_IDS, GET_REALIZATION_SUMMARY } from './promotions-layout.graphql';

/** Время начала акции для сравнения; невалидная дата → 0 */
function promotionDateFromMs(p: Promotion): number {
	const d = typeof p.dateFrom === 'string' ? new Date(p.dateFrom) : p.dateFrom;
	return d instanceof Date && !isNaN(d.getTime()) ? d.getTime() : 0;
}

/** Время окончания — для разрешения ничьих при одинаковом dateFrom */
function promotionDateToMs(p: Promotion): number {
	const d = typeof p.dateTo === 'string' ? new Date(p.dateTo) : p.dateTo;
	return d instanceof Date && !isNaN(d.getTime()) ? d.getTime() : 0;
}

interface SummaryResponse {
	summary: SaleSummary[];
}

interface ClientsIdsResponse {
	clients: Array<{ id: number }>;
}

/** Сериализует фильтр для GraphQL (даты в ISO-строки). */
function serializeSummaryFilter<T extends Record<string, unknown>>(obj: T): T {
	const out = { ...obj } as Record<string, unknown>;
	const period = out['period'];
	if (Array.isArray(period) && period.length === 2) {
		out['period'] = period.map((d: unknown) =>
			d instanceof Date ? d.toISOString() : d,
		);
	}
	return out as T;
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

	/**
	 * Только текущий и прошлый месяц; если пусто — все.
	 * Порядок кнопок всегда по датам из конфига, а не по порядку объявления в getPromotionsConfig:
	 * сначала более позднее начало (dateFrom), при равенстве — более поздний конец (dateTo), затем id.
	 */
	readonly visiblePromotions = computed(() => {
		const list = this.allPromotions();
		const now = new Date();
		const currentMonth = now.getMonth();
		const currentYear = now.getFullYear();
		const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
		const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

		const filtered = list.filter(p => {
			const d = typeof p.dateFrom === 'string' ? new Date(p.dateFrom) : p.dateFrom;
			if (!(d instanceof Date) || isNaN(d.getTime())) return false;
			const m = d.getMonth();
			const y = d.getFullYear();
			return (m === currentMonth && y === currentYear) || (m === prevMonth && y === prevYear);
		});
		const result = filtered.length > 0 ? filtered : list;
		return [...result].sort((a, b) => {
			const fa = promotionDateFromMs(a);
			const fb = promotionDateFromMs(b);
			if (fb !== fa) return fb - fa;
			const ta = promotionDateToMs(a);
			const tb = promotionDateToMs(b);
			if (tb !== ta) return tb - ta;
			return (a.id ?? 0) - (b.id ?? 0);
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
		const mapperKey = promotion.settings?.mapper;
		const dataConfig = this.getDataConfig(promotion);
		if (!dataConfig || !mapperKey) {
			this.tableData.set([]);
			return;
		}

		const dataPeriod = promotion.settings!.dataPeriod;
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
		this.loadingSummary.set(true);

		if (dataConfig.type === 'summary') {
			this.runSummaryQuery(
				{ ...serializeSummaryFilter(dataConfig.filter as Record<string, unknown>), period },
				mapperKey,
			);
			return;
		}

		// type === 'client': сначала clients, потом summary с clientIds
		const includeSummaryFilters = (dataConfig.clientSummaryFilters.includeSummaryFilters ?? []).map(
			f => serializeSummaryFilter(f as Record<string, unknown>),
		);
		const excludeSummaryFilters = (dataConfig.clientSummaryFilters.excludeSummaryFilters ?? []).map(
			f => serializeSummaryFilter(f as Record<string, unknown>),
		);

		this.apollo
			.query<ClientsIdsResponse>({
				query: GET_CLIENTS_IDS,
				variables: { includeSummaryFilters, excludeSummaryFilters },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const clientIds = (result.data?.clients ?? []).map(c => c.id);
					const filter = {
						...serializeSummaryFilter(dataConfig.filter as Record<string, unknown>),
						period,
						clientIds,
					} as Record<string, unknown>;
					this.runSummaryQuery(filter, mapperKey);
				},
				error: () => {
					this.tableData.set([]);
					this.loadingSummary.set(false);
				},
			});
	}

	/** Конфиг источника данных: data либо legacy filter. */
	private getDataConfig(promotion: Promotion): PromotionDataSettings | null {
		if (promotion.settings?.data) {
			return promotion.settings.data;
		}
		if (promotion.settings?.filter) {
			return { type: 'summary', filter: promotion.settings.filter };
		}
		return null;
	}

	private runSummaryQuery(filter: Record<string, unknown>, mapperKey: string): void {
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
