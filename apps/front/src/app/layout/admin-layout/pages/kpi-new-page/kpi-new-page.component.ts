import {
	ChangeDetectorRef,
	Component,
	DestroyRef,
	ElementRef,
	inject,
	OnDestroy,
	OnInit,
	ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { catchError, filter, map } from 'rxjs/operators';
import { EMPTY } from 'rxjs';
import { DrawerModule } from 'primeng/drawer';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { TooltipModule } from 'primeng/tooltip';
import { KPI_NEW_PAGE_DATA } from './kpi-new-page.query';
import {
	kpiTilesForTeamRows,
	kpiTilesForUserRow,
	type KpiNewKpiMetricsTileBlock,
	type KpiNewTileView,
} from './kpi-new-tiles';
import { MANAGER_SALES_PLAN_SNAPSHOTS } from '../kpi-page/manager-sales-plan-snapshots.query';
import type { ManagerSalesPlanSnapshotGql } from '../kpi-page/models';
import { KpiMetricsTableComponent } from '../kpi-page/kpi-metrics-table/kpi-metrics-table.component';
import { UserBaseOutput, UserOutput } from '../../../../../../../common/back-gql/graphql';
import { environment } from '../../../../../environments/environment';
import { aggregateTeamKpiSnapshots } from './aggregate-team-kpi-snapshots';
import {
	emptyMetricRecord,
	KPI_NEW_METRICS,
	KPI_NEW_METRIC_BY_ID,
	pickKpiTriple,
	type KpiNewKpiBaseFragment,
	type KpiNewMetricDefinition,
	type KpiNewMetricId,
	type KpiNewTriple,
} from './kpi-new-metric-registry';
import { KpiAnimatedMetricValueComponent } from './kpi-animated-metric-value.component';

/** Строка отчёта KPI New (фрагмент одного запроса). */
export type KpiNewPageSnapshot = {
	userId: number;
	kpiBase?: KpiNewKpiBaseFragment | null;
	kpiMetrics?: KpiNewKpiMetricsTileBlock | null;
	manager?: KpiNewPageManager | null;
};

type KpiNewPageManager = {
	id: number;
	shortName?: string | null;
	lastName?: string | null;
	name?: string | null;
	email?: string | null;
	photoFile?: { filepath?: string | null } | null;
	section?: {
		id: number;
		title?: string | null;
		parentId?: number | null;
		headUser?: UserBaseOutput | null;
	} | null;
};

/** Доли двухсегментной полосы (как `kpiCardStrip` на бэке). */
export type KpiNewPlanBarSplit = {
	forecastShareOfPlanPercent: number;
	factShareOfForecastPercent: number;
	forecastRemainderPercent: number;
};

/** Столбец «секция»: сверху руководитель секции, снизу снимки менеджеров. */
export interface KpiNewSectionColumn {
	sectionId: number;
	title: string;
	headUser: UserBaseOutput | null;
	snapshots: KpiNewPageSnapshot[];
}

/** Строка участвует в колонках KPI New только при заданном месячном плане продаж > 0. */
function snapshotHasPositiveMonthlySalesPlan(row: KpiNewPageSnapshot): boolean {
	const p = row.kpiBase?.salesMonthlyPlanAmount;
	return p != null && Number.isFinite(Number(p)) && Number(p) > 0;
}

@Component({
	selector: 'ets-kpi-new-page',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		DrawerModule,
		ButtonModule,
		SelectModule,
		CheckboxModule,
		TooltipModule,
		KpiMetricsTableComponent,
		KpiAnimatedMetricValueComponent,
	],
	templateUrl: './kpi-new-page.component.html',
	styleUrl: './kpi-new-page.component.css',
})
export class KpiNewPageComponent implements OnInit, OnDestroy {
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly destroyRef = inject(DestroyRef);

	@ViewChild('kpiRoot', { read: ElementRef }) private kpiRoot?: ElementRef<HTMLElement>;
	@ViewChild('detailDrawerHeadRef', { read: ElementRef })
	private detailDrawerHeadRef?: ElementRef<HTMLElement>;
	@ViewChild('detailDrawerBodyRef', { read: ElementRef })
	private detailDrawerBodyRef?: ElementRef<HTMLElement>;

	/** Край скролла столбцов: левый (-1), нет (0), правый (1). */
	private columnsScrollDir: -1 | 0 | 1 = 0;
	/** Единственная цепочка rAF (без дублирования из-за обнуления id в начале кадра). */
	private columnsScrollLoopActive = false;
	/** Базовая скорость; итог умножается на {@link columnsScrollBoost} (глубина в «край»). */
	private readonly columnsScrollPxPerFrame = 9;
	/** 0–1: чем ближе к внешнему краю зоны (25%), тем сильнее тянет. */
	private columnsScrollBoost = 1;
	/** Запоминаем viewport при mousemove — в rAF нет исходного event. */
	private columnsViewportEl: HTMLElement | null = null;

	loading = true;
	error: string | null = null;
	/** Последняя загрузка отчёта (для пересортировки при смене метрики ранжирования). */
	private reportRows: KpiNewPageSnapshot[] = [];
	/**
	 * Показатели по пользователю: по каждой метрике из {@link KPI_NEW_METRICS} тройка план/факт/прогноз.
	 */
	kpiValuesByUserId = new Map<number, Record<KpiNewMetricId, KpiNewTriple>>();
	/** По какой метрике сортируем столбцы и сотрудников, цифры в шапке карточек и единственная полоса прогресса. */
	rankMetricId: KpiNewMetricId = 'salesMonthly';
	readonly kpiMetricSelectOptions = KPI_NEW_METRICS.map(m => ({ label: m.label, value: m.id }));

	/** Панель «Показывать показатели на плитке»: норма/факт по показателям под полосами прогресса. */
	showKpiTiles = false;

	/**
	 * Кэш плитки (те же значения, что колонка «норма/факт» в таблице drawer),
	 * пересчитывается в {@link applyPageData} / {@link applyRankingOnly}.
	 */
	private readonly kpiTileGridByUserId = new Map<number, KpiNewTileView[]>();
	private readonly kpiTileGridBySectionId = new Map<number, KpiNewTileView[]>();
	private kpiTileGridCompany: KpiNewTileView[] = [];

	sectionColumns: KpiNewSectionColumn[] = [];
	/** Сводная таблица в drawer открыта для «Компании» (агрегация всех userIds отчёта). */
	selectedCompanyKpi = false;

	/** Выбранный сотрудник: подсветка карточки + панель справа с таблицей KPI. */
	detailDrawerVisible = false;
	/** Резервная подпись (например, пока нет {@link drawerEmployeeUser}). */
	detailDrawerTitle = '';
	/** Режим шапки drawer: сотрудник / команда / компания. */
	detailDrawerMode: 'employee' | 'team' | 'company' = 'employee';
	/** Шапка drawer для сотрудника (фото и имя с карточки). */
	drawerEmployeeUser: UserOutput | null = null;
	/** Шапка drawer для команды — руководитель секции. */
	drawerTeamHeadUser: UserBaseOutput | null = null;
	/** Подзаголовок в шапке drawer при открытии команды (название секции). */
	drawerSectionTitle = '';
	selectedEmployeeUserId: number | null = null;
	/** Выбранная секция для сводной таблицы KPI команды (шапка столбца). */
	selectedTeamSectionId: number | null = null;
	detailSnapshot: ManagerSalesPlanSnapshotGql | null = null;
	detailLoading = false;

	private readonly salesFactFormatter = new Intl.NumberFormat('ru-RU', {
		maximumFractionDigits: 0,
	});

	/** Не пересекается с реальными section id — для {@link aggregateTeamKpiSnapshots}. */
	private readonly companyKpiPseudoSectionId = 9_000_001;

	/** Интервал фонового обновления отчёта на странице. */
	private static readonly POLL_INTERVAL_MS = 10 * 60 * 1000;

	ngOnInit(): void {
		this.apollo
			.watchQuery<{ managerSalesPlanSnapshots: KpiNewPageSnapshot[] }>({
				query: KPI_NEW_PAGE_DATA,
				variables: { filter: null },
				fetchPolicy: 'network-only',
				pollInterval: KpiNewPageComponent.POLL_INTERVAL_MS,
			})
			.valueChanges.pipe(
				takeUntilDestroyed(this.destroyRef),
				filter(r => !r.loading && r.data != null),
				map(r =>
					(r.data?.managerSalesPlanSnapshots ?? []).filter(
						snapshotHasPositiveMonthlySalesPlan,
					),
				),
				catchError(() => {
					if (this.reportRows.length === 0) {
						this.error = 'Не удалось загрузить managerSalesPlanSnapshots.';
						this.loading = false;
					}
					return EMPTY;
				}),
			)
			.subscribe({
				next: report => {
					const isRefresh = this.reportRows.length > 0;
					this.applyPageData(report, { animateLayout: isRefresh });
					this.loading = false;
					this.error = null;
					this.cdr.markForCheck();
				},
			});
	}

	ngOnDestroy(): void {
		this.stopColumnsAutoScroll();
		this.columnsViewportEl = null;
	}

	/**
	 * Левая/правая четверть ширины области столбцов: плавный горизонтальный скролл.
	 * Скроллер ищем через DOM от контейнера — не зависит от ViewChild (блок рендерится после загрузки данных).
	 */
	onColumnsViewportMouseMove(ev: MouseEvent): void {
		const vp = ev.currentTarget as HTMLElement | null;
		if (!vp) {
			return;
		}
		this.columnsViewportEl = vp;
		const scroller = vp.querySelector<HTMLElement>('.kpi-new__columns-scroller');
		if (!scroller) {
			return;
		}
		const rect = vp.getBoundingClientRect();
		const x = ev.clientX - rect.left;
		const w = rect.width;
		if (w <= 0) {
			return;
		}
		const edge = w * 0.25;
		let dir: -1 | 0 | 1 = 0;
		let boost = 1;
		if (x < edge) {
			dir = -1;
			boost = edge > 0 ? (edge - x) / edge : 1;
		} else if (x > w - edge) {
			dir = 1;
			boost = edge > 0 ? (x - (w - edge)) / edge : 1;
		}
		this.columnsScrollDir = dir;
		this.columnsScrollBoost = Math.min(1, Math.max(0.12, boost));

		if (dir !== 0 && !this.columnsScrollLoopActive) {
			this.columnsScrollLoopActive = true;
			const tick = (): void => {
				if (this.columnsScrollDir === 0) {
					this.columnsScrollLoopActive = false;
					return;
				}
				const el = this.columnsViewportEl?.querySelector<HTMLElement>(
					'.kpi-new__columns-scroller',
				);
				if (!el) {
					this.columnsScrollLoopActive = false;
					return;
				}
				const max = el.scrollWidth - el.clientWidth;
				if (max <= 1) {
					this.columnsScrollLoopActive = false;
					return;
				}
				const rawDelta =
					this.columnsScrollPxPerFrame * this.columnsScrollBoost * this.columnsScrollDir;
				const next = Math.max(0, Math.min(max, el.scrollLeft + rawDelta));
				el.scrollLeft = next;

				const atLeft = this.columnsScrollDir === -1 && next <= 0;
				const atRight = this.columnsScrollDir === 1 && next >= max - 1;
				if (atLeft || atRight) {
					this.columnsScrollLoopActive = false;
					return;
				}
				requestAnimationFrame(tick);
			};
			requestAnimationFrame(tick);
		}
	}

	onColumnsViewportMouseLeave(): void {
		this.columnsViewportEl = null;
		this.stopColumnsAutoScroll();
	}

	private stopColumnsAutoScroll(): void {
		this.columnsScrollDir = 0;
		this.columnsScrollLoopActive = false;
	}

	private applyPageData(
		report: KpiNewPageSnapshot[],
		options?: { animateLayout?: boolean },
	): void {
		const animateLayout =
			options?.animateLayout === true && this.reportRows.length > 0;
		const root = this.kpiRoot?.nativeElement ?? null;
		const prevRects =
			animateLayout && root != null ? this.captureFlipRects(root) : null;

		this.reportRows = report;
		const map = new Map<number, Record<KpiNewMetricId, KpiNewTriple>>();
		for (const row of report) {
			const rec = emptyMetricRecord();
			for (const m of KPI_NEW_METRICS) {
				rec[m.id] = pickKpiTriple(row.kpiBase, m.id);
			}
			map.set(row.userId, rec);
		}
		this.kpiValuesByUserId = map;

		const columnsAll = this.buildSectionColumns(report).map(col => ({
			...col,
			snapshots: this.sortSnapshotsByRankMetric(col.snapshots),
		}));
		this.sectionColumns = this.sortSectionColumnsByRankMetric(columnsAll);
		this.rebuildKpiTileCache();

		if (prevRects != null && prevRects.size > 0 && root != null) {
			this.cdr.detectChanges();
			this.scheduleLayoutFlip(root, prevRects);
		}
	}

	private applyRankingOnly(options?: { animateLayout?: boolean }): void {
		if (this.reportRows.length === 0) {
			this.sectionColumns = [];
			this.clearKpiTileCache();
			this.cdr.markForCheck();
			return;
		}
		const animateLayout =
			options?.animateLayout === true && this.sectionColumns.length > 0;
		const root = this.kpiRoot?.nativeElement ?? null;
		const prevRects =
			animateLayout && root != null ? this.captureFlipRects(root) : null;

		const columnsAll = this.buildSectionColumns(this.reportRows).map(col => ({
			...col,
			snapshots: this.sortSnapshotsByRankMetric(col.snapshots),
		}));
		this.sectionColumns = this.sortSectionColumnsByRankMetric(columnsAll);
		this.rebuildKpiTileCache();

		if (prevRects != null && prevRects.size > 0 && root != null) {
			this.cdr.detectChanges();
			this.scheduleLayoutFlip(root, prevRects);
		} else {
			this.cdr.markForCheck();
		}
	}

	private captureFlipRects(root: HTMLElement): Map<string, DOMRectReadOnly> {
		const out = new Map<string, DOMRectReadOnly>();
		const nodes = root.querySelectorAll<HTMLElement>('[data-kpi-flip-id]');
		for (let i = 0; i < nodes.length; i++) {
			const el = nodes[i];
			const id = el.dataset['kpiFlipId']?.trim();
			if (id) {
				out.set(id, el.getBoundingClientRect());
			}
		}
		return out;
	}

	private scheduleLayoutFlip(
		root: HTMLElement,
		prevRects: Map<string, DOMRectReadOnly>,
	): void {
		const durationMs = 560;
		const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				for (const [id, prev] of prevRects) {
					const escaped =
						typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
							? CSS.escape(id)
							: id.replace(/"/g, '\\"');
					const el = root.querySelector<HTMLElement>(
						`[data-kpi-flip-id="${escaped}"]`,
					);
					if (el == null) {
						continue;
					}
					const next = el.getBoundingClientRect();
					const dx = prev.left - next.left;
					const dy = prev.top - next.top;
					if (Math.abs(dx) < 0.6 && Math.abs(dy) < 0.6) {
						continue;
					}
					el.style.willChange = 'transform';
					el.style.transition = 'none';
					el.style.transform = `translate(${dx}px, ${dy}px)`;
					void el.offsetWidth;
					el.style.transition = `transform ${durationMs}ms ${easing}`;
					el.style.transform = '';
					let finished = false;
					const done = (): void => {
						if (finished) {
							return;
						}
						finished = true;
						el.style.transition = '';
						el.style.transform = '';
						el.style.willChange = '';
					};
					const onEnd = (ev: TransitionEvent): void => {
						if (ev.target === el && ev.propertyName === 'transform') {
							el.removeEventListener('transitionend', onEnd);
							done();
						}
					};
					el.addEventListener('transitionend', onEnd);
					window.setTimeout(() => {
						el.removeEventListener('transitionend', onEnd);
						done();
					}, durationMs + 80);
				}
			});
		});
	}

	private clearKpiTileCache(): void {
		this.kpiTileGridByUserId.clear();
		this.kpiTileGridBySectionId.clear();
		this.kpiTileGridCompany = [];
	}

	/** Данные для плитки совпадают с подмножеством строк KPI-таблицы в drawer (норма/факт, normMet). */
	private rebuildKpiTileCache(): void {
		this.kpiTileGridByUserId.clear();
		for (const row of this.reportRows) {
			this.kpiTileGridByUserId.set(row.userId, kpiTilesForUserRow(row));
		}
		this.kpiTileGridBySectionId.clear();
		for (const col of this.sectionColumns) {
			this.kpiTileGridBySectionId.set(col.sectionId, kpiTilesForTeamRows(col.snapshots));
		}
		this.kpiTileGridCompany = kpiTilesForTeamRows(this.reportRows);
	}

	onRankMetricIdChange(id: KpiNewMetricId): void {
		this.rankMetricId = id;
		this.applyRankingOnly({ animateLayout: this.sectionColumns.length > 0 });
	}

	rankMetricDef(): KpiNewMetricDefinition {
		return KPI_NEW_METRIC_BY_ID[this.rankMetricId];
	}

	/** Одна полоса на карточке — по выбранному «Ранжирование…». */
	cardBarMetricIds(): KpiNewMetricId[] {
		return [this.rankMetricId];
	}

	private getTriple(userId: number, metricId: KpiNewMetricId): KpiNewTriple {
		return (
			this.kpiValuesByUserId.get(userId)?.[metricId] ?? {
				plan: null,
				fact: null,
				forecast: null,
			}
		);
	}

	/** Число для анимации «Факт, ₽» на карточке сотрудника (метрика ранжирования). */
	salesFactNumber(userId: number): number | null {
		const t = this.getTriple(userId, this.rankMetricId);
		return t.fact;
	}

	/** Доля факт/план, %, для анимации подписи на карточке сотрудника. */
	rankMetricRatioPercentForUser(userId: number): number | null {
		const t = this.getTriple(userId, this.rankMetricId);
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return null;
		}
		return (t.fact / t.plan) * 100;
	}

	/** Доля прогноз/план, % (сырое), вторая часть пары «факт% / прогноз%». */
	rankMetricForecastRatioPercentForUser(userId: number): number | null {
		const t = this.getTriple(userId, this.rankMetricId);
		if (t.plan == null || t.plan <= 0 || t.forecast == null || t.forecast <= 0) {
			return null;
		}
		return (t.forecast / t.plan) * 100;
	}

	/** На карточке сотрудника — две доли через «/», когда есть split-полоса прогноза. */
	memberCardShowsForecastPercentPair(userId: number): boolean {
		return (
			this.rankMetricDef().showForecastInCompanyHeader &&
			this.metricPlanBarSplitUser(userId, this.rankMetricId) != null
		);
	}

	/**
	 * Вторая доля в «факт% / прогноз%» на карточке сотрудника — одно число, формат как у percent1.
	 */
	memberForecastPercentPairSuffix(userId: number): string {
		const raw = this.rankMetricForecastRatioPercentForUser(userId);
		if (raw == null) {
			return '—';
		}
		const rounded = Math.round(raw * 10) / 10;
		const s = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
		return `${s}%`;
	}

	/** Σ факт по метрике ранжирования для анимации суммы на карточке секции. */
	sectionAggregateFactNumber(col: KpiNewSectionColumn): number | null {
		if (col.snapshots.length === 0) {
			return null;
		}
		const { factSum } = this.sectionTripleSums(col, this.rankMetricId);
		return factSum;
	}

	/** Σ прогноз по команде (метрика ранжирования), для правой колонки шапки секции. */
	sectionAggregateForecastNumber(col: KpiNewSectionColumn): number | null {
		if (col.snapshots.length === 0) {
			return null;
		}
		const { forecastSum } = this.sectionTripleSums(col, this.rankMetricId);
		return forecastSum;
	}

	/** Есть Σплан > 0 по секции — показывать блок «Выполнение / Прогноз». */
	sectionHasPlanForPercentRow(col: KpiNewSectionColumn): boolean {
		if (col.snapshots.length === 0) {
			return false;
		}
		const { planSum } = this.sectionTripleSums(col, this.rankMetricId);
		return planSum > 0;
	}

	/** Сырое % факт/план по Σ команды (как {@link companyFactToPlanRawPercent}). */
	sectionFactToPlanRawPercent(col: KpiNewSectionColumn): number | null {
		const { planSum, factSum } = this.sectionTripleSums(col, this.rankMetricId);
		if (planSum <= 0) {
			return null;
		}
		return (factSum / planSum) * 100;
	}

	/** Сырое % прогноз/план по Σ команды (как {@link companyForecastToPlanRawPercent}). */
	sectionForecastToPlanRawPercent(col: KpiNewSectionColumn): number | null {
		const sums = this.sectionTripleSums(col, this.rankMetricId);
		if (
			!this.rankMetricDef().showForecastInCompanyHeader ||
			sums.planSum <= 0 ||
			sums.forecastSum <= 0
		) {
			return null;
		}
		return (sums.forecastSum / sums.planSum) * 100;
	}

	companyPlanSumNumber(): number | null {
		if (this.kpiValuesByUserId.size === 0) {
			return null;
		}
		const { planSum } = this.companyTripleSums(this.rankMetricId);
		return planSum;
	}

	companyFactSumNumber(): number | null {
		if (this.kpiValuesByUserId.size === 0) {
			return null;
		}
		const { factSum } = this.companyTripleSums(this.rankMetricId);
		return factSum;
	}

	companyForecastSumNumber(): number | null {
		if (this.kpiValuesByUserId.size === 0) {
			return null;
		}
		const { forecastSum } = this.companyTripleSums(this.rankMetricId);
		return forecastSum;
	}

	/** Сырое % факт/план по компании (как в строке «Факт: N%»). */
	companyFactToPlanRawPercent(): number | null {
		const { planSum, factSum } = this.companyTripleSums(this.rankMetricId);
		if (planSum <= 0) {
			return null;
		}
		return (factSum / planSum) * 100;
	}

	companyForecastToPlanRawPercent(): number | null {
		const sums = this.companyTripleSums(this.rankMetricId);
		if (
			!this.rankMetricDef().showForecastInCompanyHeader ||
			sums.planSum <= 0 ||
			sums.forecastSum <= 0
		) {
			return null;
		}
		return (sums.forecastSum / sums.planSum) * 100;
	}

	sectionTripleSums(
		col: KpiNewSectionColumn,
		metricId: KpiNewMetricId,
	): { planSum: number; factSum: number; forecastSum: number } {
		let planSum = 0;
		let factSum = 0;
		let forecastSum = 0;
		for (const s of col.snapshots) {
			const t = this.getTriple(s.userId, metricId);
			if (t.plan != null) {
				planSum += t.plan;
			}
			if (t.fact != null) {
				factSum += t.fact;
			}
			if (t.forecast != null) {
				forecastSum += t.forecast;
			}
		}
		return { planSum, factSum, forecastSum };
	}

	companyTripleSums(metricId: KpiNewMetricId): {
		planSum: number;
		factSum: number;
		forecastSum: number;
	} {
		let planSum = 0;
		let factSum = 0;
		let forecastSum = 0;
		for (const [, rec] of this.kpiValuesByUserId) {
			const t = rec[metricId];
			if (t.plan != null) {
				planSum += t.plan;
			}
			if (t.fact != null) {
				factSum += t.fact;
			}
			if (t.forecast != null) {
				forecastSum += t.forecast;
			}
		}
		return { planSum, factSum, forecastSum };
	}

	/**
	 * Группировка по section из отчёта. Порядок столбцов — в {@link sortSectionColumnsByTeamAggregateCompletion}.
	 * Сортировка сотрудников внутри столбца — в {@link sortSnapshotsByPlanCompletion}.
	 */
	private buildSectionColumns(snapshots: KpiNewPageSnapshot[]): KpiNewSectionColumn[] {
		const bySec = new Map<
			number,
			{ title: string; headUser: UserBaseOutput | null; snapshots: KpiNewPageSnapshot[] }
		>();
		const firstSeenOrder: number[] = [];
		for (const s of snapshots) {
			const sec = s.manager?.section;
			if (!sec?.id) {
				continue;
			}
			if (!bySec.has(sec.id)) {
				bySec.set(sec.id, {
					title: sec.title?.trim() || `Секция ${sec.id}`,
					headUser: sec.headUser ?? null,
					snapshots: [],
				});
				firstSeenOrder.push(sec.id);
			} else {
				const existing = bySec.get(sec.id);
				if (existing != null && existing.headUser == null && sec.headUser) {
					existing.headUser = sec.headUser;
				}
			}
			const blockForSnapshot = bySec.get(sec.id);
			if (blockForSnapshot != null) {
				blockForSnapshot.snapshots.push(s);
			}
		}
		const columns: KpiNewSectionColumn[] = [];
		for (const sectionId of firstSeenOrder) {
			const v = bySec.get(sectionId);
			if (v != null) {
				columns.push({
					sectionId,
					title: v.title,
					headUser: v.headUser,
					snapshots: v.snapshots,
				});
			}
		}
		return columns;
	}

	/** Левее — секции с большим Σфакт / Σплан по выбранной метрике ранжирования. */
	private sortSectionColumnsByRankMetric(cols: KpiNewSectionColumn[]): KpiNewSectionColumn[] {
		const mid = this.rankMetricId;
		const ratio = (c: KpiNewSectionColumn): number => {
			const { planSum, factSum } = this.sectionTripleSums(c, mid);
			return planSum > 0 ? (factSum / planSum) * 100 : Number.NEGATIVE_INFINITY;
		};
		return [...cols].sort((a, b) => {
			const d = ratio(b) - ratio(a);
			if (d !== 0) {
				return d;
			}
			return a.sectionId - b.sectionId;
		});
	}

	/** Внутри секции: выше при большей доле факт/план по метрике ранжирования. */
	private sortSnapshotsByRankMetric(snapshots: KpiNewPageSnapshot[]): KpiNewPageSnapshot[] {
		const mid = this.rankMetricId;
		const ratio = (userId: number): number => {
			const t = this.getTriple(userId, mid);
			if (t.plan == null || t.plan <= 0 || t.fact == null) {
				return Number.NEGATIVE_INFINITY;
			}
			return (t.fact / t.plan) * 100;
		};
		return [...snapshots].sort((a, b) => {
			const d = ratio(b.userId) - ratio(a.userId);
			if (d !== 0) {
				return d;
			}
			return a.userId - b.userId;
		});
	}

	/** Менеджер из строки отчёта в формате UserOutput для шаблона (фото, shortName). */
	columnManagerUser(m: KpiNewPageManager | null | undefined): UserOutput | null {
		if (!m) {
			return null;
		}
		return this.snapshotManagerToUserOutput(m);
	}

	private snapshotManagerToUserOutput(m: KpiNewPageManager): UserOutput {
		return {
			__typename: 'UserOutput',
			id: m.id,
			shortName: m.shortName ?? undefined,
			lastName: m.lastName ?? undefined,
			name: m.name ?? undefined,
			email: m.email ?? undefined,
			photoFile: m.photoFile
				? { __typename: 'FileOutput', filepath: m.photoFile.filepath ?? undefined }
				: undefined,
		} as UserOutput;
	}

	onEmployeeCardClick(userId: number, user: UserOutput, sectionTitle: string): void {
		this.selectedCompanyKpi = false;
		this.selectedTeamSectionId = null;
		this.selectedEmployeeUserId = userId;
		this.detailDrawerMode = 'employee';
		this.drawerEmployeeUser = user;
		this.drawerTeamHeadUser = null;
		this.drawerSectionTitle = sectionTitle.trim();
		this.detailDrawerTitle = this.userDisplayName(user).trim() || `Сотрудник ${userId}`;
		this.detailDrawerVisible = true;
		this.loadEmployeeDetailSnapshot(userId);
		this.cdr.markForCheck();
	}

	/** Клик по шапке столбца (руководитель + блок команды): таблица KPI с агрегацией по сотрудникам секции. */
	onSectionColumnHeadClick(col: KpiNewSectionColumn): void {
		const userIds = [...new Set(col.snapshots.map(s => s.userId))];
		if (userIds.length === 0) {
			return;
		}
		this.selectedCompanyKpi = false;
		this.selectedEmployeeUserId = null;
		this.selectedTeamSectionId = col.sectionId;
		this.detailDrawerMode = 'team';
		this.drawerEmployeeUser = null;
		this.drawerTeamHeadUser = col.headUser;
		this.drawerSectionTitle = col.title.trim();
		this.detailDrawerTitle = `${this.drawerSectionTitle} · команда`;
		this.detailDrawerVisible = true;
		this.loadAggregatedKpiSnapshot(userIds, col.sectionId);
		this.cdr.markForCheck();
	}

	/** Блок «Компания»: те же Σ план/факт/прогноз и таблица KPI по сумме всех сотрудников отчёта. */
	onCompanyHeadClick(): void {
		const userIds = [...this.kpiValuesByUserId.keys()];
		if (userIds.length === 0) {
			return;
		}
		this.selectedCompanyKpi = true;
		this.selectedEmployeeUserId = null;
		this.selectedTeamSectionId = null;
		this.detailDrawerMode = 'company';
		this.drawerEmployeeUser = null;
		this.drawerTeamHeadUser = null;
		this.drawerSectionTitle = '';
		this.detailDrawerTitle = 'Компания';
		this.detailDrawerVisible = true;
		this.loadAggregatedKpiSnapshot(userIds, this.companyKpiPseudoSectionId);
		this.cdr.markForCheck();
	}

	onDetailDrawerVisibleChange(visible: boolean): void {
		this.detailDrawerVisible = visible;
		if (!visible) {
			this.selectedCompanyKpi = false;
			this.selectedEmployeeUserId = null;
			this.selectedTeamSectionId = null;
			this.detailSnapshot = null;
			this.detailDrawerTitle = '';
			this.detailDrawerMode = 'employee';
			this.drawerEmployeeUser = null;
			this.drawerTeamHeadUser = null;
			this.drawerSectionTitle = '';
			this.detailLoading = false;
		}
		this.cdr.markForCheck();
	}

	printDetailDrawer(): void {
		const headerEl = this.detailDrawerHeadRef?.nativeElement ?? null;
		const bodyEl = this.detailDrawerBodyRef?.nativeElement ?? null;
		if (headerEl == null || bodyEl == null) {
			return;
		}
		const printWindow = window.open('', '_blank', 'width=1100,height=800');
		if (printWindow == null) {
			return;
		}

		const headStyles = Array.from(
			document.head.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
				'link[rel="stylesheet"], style',
			),
		)
			.map(node => node.outerHTML)
			.join('\n');
		const drawerHeaderHtml = headerEl.outerHTML;
		const drawerContentHtml = bodyEl.outerHTML;

		printWindow.document.open();
		printWindow.document.write(`<!doctype html>
<html lang="ru">
	<head>
		<meta charset="utf-8" />
		<title>Печать KPI</title>
		${headStyles}
		<style>
			body {
				margin: 0;
				padding: 24px;
				background: #fff;
			}
			.print-drawer {
				max-width: 900px;
				margin: 0 auto;
			}
			.p-drawer-header-actions,
			.p-drawer-close-button {
				display: none !important;
			}
			.print-drawer [role='progressbar'] {
				display: none !important;
			}
		</style>
	</head>
	<body>
		<div class="print-drawer">
			${drawerHeaderHtml}
			${drawerContentHtml}
		</div>
	</body>
</html>`);
		printWindow.document.close();
		window.setTimeout(() => {
			printWindow.focus();
			printWindow.print();
			printWindow.close();
		}, 150);
	}

	private loadEmployeeDetailSnapshot(userId: number): void {
		this.detailLoading = true;
		this.detailSnapshot = null;
		this.apollo
			.query<{ managerSalesPlanSnapshots: ManagerSalesPlanSnapshotGql[] }>({
				query: MANAGER_SALES_PLAN_SNAPSHOTS,
				variables: { filter: { userIds: [userId] } },
				fetchPolicy: 'network-only',
			})
			.pipe(map(r => r.data?.managerSalesPlanSnapshots?.[0] ?? null))
			.subscribe({
				next: snap => {
					this.detailSnapshot = snap;
					this.detailLoading = false;
					this.cdr.markForCheck();
				},
				error: () => {
					this.detailSnapshot = null;
					this.detailLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	private loadAggregatedKpiSnapshot(userIds: number[], pseudoSectionId: number): void {
		this.detailLoading = true;
		this.detailSnapshot = null;
		this.apollo
			.query<{ managerSalesPlanSnapshots: ManagerSalesPlanSnapshotGql[] }>({
				query: MANAGER_SALES_PLAN_SNAPSHOTS,
				variables: { filter: { userIds } },
				fetchPolicy: 'network-only',
			})
			.pipe(map(r => r.data?.managerSalesPlanSnapshots ?? []))
			.subscribe({
				next: snaps => {
					try {
						this.detailSnapshot =
							snaps.length > 0
								? (aggregateTeamKpiSnapshots(
										snaps,
										pseudoSectionId,
									) as ManagerSalesPlanSnapshotGql)
								: null;
					} catch {
						this.detailSnapshot = null;
					}
					this.detailLoading = false;
					this.cdr.markForCheck();
				},
				error: () => {
					this.detailSnapshot = null;
					this.detailLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	headPhotoUrl(head: UserBaseOutput | null | undefined): string | null {
		const fp = head?.photoFile?.filepath?.trim();
		if (!fp) {
			return null;
		}
		return `${environment.host}/${fp}`;
	}

	userPhotoUrl(user: UserOutput | null | undefined): string | null {
		const fp = user?.photoFile?.filepath?.trim();
		if (!fp) {
			return null;
		}
		return `${environment.host}/${fp}`;
	}

	/** Первая строка шапки drawer: фамилия и имя (или «Компания»). */
	drawerHeadLastFirstLine(): string {
		if (this.detailDrawerMode === 'company') {
			return 'Компания';
		}
		if (this.detailDrawerMode === 'team') {
			return this.headLabel(this.drawerTeamHeadUser);
		}
		return this.drawerEmployeeUser
			? this.userLastFirstName(this.drawerEmployeeUser)
			: this.detailDrawerTitle || '—';
	}

	/** Вторая строка: название секции; для команды — с пометкой «по команде». */
	drawerSectionSummaryLine(): string {
		if (this.detailDrawerMode === 'company') {
			return 'Σ по всем сотрудникам отчёта';
		}
		const sec = this.drawerSectionTitle.trim();
		if (this.detailDrawerMode === 'team') {
			return sec ? `${sec} · по команде` : 'По команде';
		}
		return sec || '—';
	}

	/** Drawer открыт и есть данные для полосы метрики ранжирования. */
	drawerPlanBarVisible(): boolean {
		if (!this.detailDrawerVisible) {
			return false;
		}
		if (this.detailDrawerMode === 'company') {
			return this.kpiValuesByUserId.size > 0;
		}
		if (this.detailDrawerMode === 'team') {
			return this.selectedTeamSectionId != null;
		}
		return this.selectedEmployeeUserId != null;
	}

	/** План / факт / прогноз для drawer (кэш страницы, без ожидания detailSnapshot). */
	drawerRankTriple(): KpiNewTriple {
		if (this.detailDrawerMode === 'company') {
			const s = this.companyTripleSums(this.rankMetricId);
			return { plan: s.planSum, fact: s.factSum, forecast: s.forecastSum };
		}
		if (this.detailDrawerMode === 'team' && this.selectedTeamSectionId != null) {
			const col = this.sectionColumns.find(c => c.sectionId === this.selectedTeamSectionId);
			if (col == null) {
				return { plan: null, fact: null, forecast: null };
			}
			const s = this.sectionTripleSums(col, this.rankMetricId);
			return { plan: s.planSum, fact: s.factSum, forecast: s.forecastSum };
		}
		if (this.selectedEmployeeUserId != null) {
			return this.getTriple(this.selectedEmployeeUserId, this.rankMetricId);
		}
		return { plan: null, fact: null, forecast: null };
	}

	drawerFormatFactAmount(): string {
		const t = this.drawerRankTriple();
		if (t.fact == null) {
			return '—';
		}
		return this.salesFactFormatter.format(t.fact);
	}

	drawerFormatForecastAmount(): string {
		const t = this.drawerRankTriple();
		if (t.forecast == null || t.forecast <= 0) {
			return '—';
		}
		return this.salesFactFormatter.format(t.forecast);
	}

	drawerFactToPlanPercentDisplay(): string {
		const t = this.drawerRankTriple();
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return '—';
		}
		return this.formatFactToPlanPercentLabel(t.fact, t.plan);
	}

	drawerForecastToPlanPercentDisplay(): string {
		const t = this.drawerRankTriple();
		if (t.plan == null || t.plan <= 0 || t.forecast == null || t.forecast <= 0) {
			return '—';
		}
		return this.formatFactToPlanPercentLabel(t.forecast, t.plan);
	}

	drawerPlanBarSplit(): KpiNewPlanBarSplit | null {
		if (!this.drawerPlanBarVisible() || !this.rankMetricDef().useSplitProgressBar) {
			return null;
		}
		const t = this.drawerRankTriple();
		return this.buildPlanBarSplit(t.plan ?? 0, t.fact ?? 0, t.forecast ?? 0);
	}

	drawerSimplePlanProgressPercent(): number {
		const t = this.drawerRankTriple();
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return 0;
		}
		const raw = (t.fact / t.plan) * 100;
		return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
	}

	drawerForecastSegmentClass(): string {
		const t = this.drawerRankTriple();
		if (t.plan == null || t.plan <= 0 || t.forecast == null || t.forecast <= 0) {
			return 'org__member-plan-bar__fill--forecast-warn';
		}
		return (t.forecast / t.plan) * 100 > 100
			? 'org__member-plan-bar__fill--forecast-good'
			: 'org__member-plan-bar__fill--forecast-warn';
	}

	drawerRankBarAriaLabel(): string {
		const name = this.rankMetricDef().shortBarLabel;
		const t = this.drawerRankTriple();
		const factP =
			t.plan != null && t.plan > 0 && t.fact != null
				? Math.max(0, Math.min(100, Math.round(((t.fact / t.plan) * 100) * 10) / 10))
				: 0;
		if (this.drawerPlanBarSplit() != null) {
			const frc =
				t.plan != null && t.plan > 0 && t.forecast != null && t.forecast > 0
					? Math.round(((t.forecast / t.plan) * 100) * 10) / 10
					: 0;
			return `${name}: факт к плану ${factP}%, прогноз к плану ${frc}%`;
		}
		return `${name}: выполнение плана ${factP}%`;
	}

	/** Фамилия и имя для drawer (явно lastName + name, без приоритета shortName). */
	userLastFirstName(user: UserOutput | null | undefined): string {
		if (user == null) {
			return '—';
		}
		const parts = [user.lastName, user.name].filter(p => p != null && String(p).trim() !== '');
		if (parts.length) {
			return parts.join(' ');
		}
		return this.userDisplayName(user);
	}

	headLabel(head: UserBaseOutput | null | undefined): string {
		if (head == null) {
			return '—';
		}
		const parts = [head.lastName, head.name].filter(p => p != null && String(p).trim() !== '');
		if (parts.length) {
			return parts.join(' ');
		}
		return head.email?.trim() || `ID ${head.id}`;
	}

	headUserInitial(head: UserBaseOutput | null | undefined): string {
		const ln = head?.lastName?.trim();
		if (ln) {
			return ln.charAt(0).toUpperCase();
		}
		const n = head?.name?.trim();
		if (n) {
			return n.charAt(0).toUpperCase();
		}
		return '?';
	}

	userDisplayName(user: UserOutput | null | undefined): string {
		if (user == null) {
			return '—';
		}
		const sn = user.shortName?.trim();
		if (sn) {
			return sn;
		}
		const parts = [user.lastName, user.name].filter(p => p != null && String(p).trim() !== '');
		if (parts.length) {
			return parts.join(' ');
		}
		return user.email?.trim() || `ID ${user.id}`;
	}

	userInitial(user: UserOutput | null | undefined): string {
		if (user == null) {
			return '?';
		}
		const ln = user.lastName?.trim();
		if (ln) {
			return ln.charAt(0).toUpperCase();
		}
		const n = user.name?.trim();
		if (n) {
			return n.charAt(0).toUpperCase();
		}
		return '?';
	}

	kpiTilesForMember(row: KpiNewPageSnapshot): KpiNewTileView[] {
		return this.kpiTileGridByUserId.get(row.userId) ?? [];
	}

	kpiTilesForSection(col: KpiNewSectionColumn): KpiNewTileView[] {
		return this.kpiTileGridBySectionId.get(col.sectionId) ?? [];
	}

	kpiTilesForCompany(): KpiNewTileView[] {
		return this.kpiTileGridCompany;
	}

	formatSalesFact(userId: number): string {
		const t = this.getTriple(userId, this.rankMetricId);
		if (t.fact == null) {
			return '—';
		}
		return this.salesFactFormatter.format(t.fact);
	}

	/** Над суммой на карточке сотрудника: факт/план по метрике ранжирования (как полоса). */
	rankMetricPercentLabel(userId: number): string {
		const t = this.getTriple(userId, this.rankMetricId);
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return '—';
		}
		return this.formatFactToPlanPercentLabel(t.fact, t.plan);
	}

	/** Над Σ на карточке руководителя секции: сумма факт / сумма план по команде и метрике ранжирования. */
	sectionRankMetricPercentLabel(col: KpiNewSectionColumn): string {
		const { planSum, factSum } = this.sectionTripleSums(col, this.rankMetricId);
		if (planSum <= 0) {
			return '—';
		}
		return this.formatFactToPlanPercentLabel(factSum, planSum);
	}

	private formatFactToPlanPercentLabel(fact: number, plan: number): string {
		const raw = (fact / plan) * 100;
		const rounded = Math.round(raw * 10) / 10;
		const s = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
		return `${s}%`;
	}

	/** Тултип над % на карточке сотрудника: выполнение и прогноз к плану по метрике ранжирования. */
	memberKpiCardPercentTooltip(userId: number): string {
		const t = this.getTriple(userId, this.rankMetricId);
		const exec =
			t.plan == null || t.plan <= 0 || t.fact == null
				? '—'
				: this.formatFactToPlanPercentLabel(t.fact, t.plan);
		const fc =
			t.plan == null || t.plan <= 0 || t.forecast == null || t.forecast <= 0
				? '—'
				: this.formatFactToPlanPercentLabel(t.forecast, t.plan);
		return `Процент выполнения плана: ${exec}\nПрогноз выполнения: ${fc}`;
	}

	/** Тултип над % на карточке руководителя секции (Σ команды). */
	sectionKpiCardPercentTooltip(col: KpiNewSectionColumn): string {
		const { planSum, factSum, forecastSum } = this.sectionTripleSums(col, this.rankMetricId);
		const exec =
			planSum <= 0 ? '—' : this.formatFactToPlanPercentLabel(factSum, planSum);
		const fc =
			planSum <= 0 || forecastSum <= 0
				? '—'
				: this.formatFactToPlanPercentLabel(forecastSum, planSum);
		return `Процент выполнения плана: ${exec}\nПрогноз выполнения: ${fc}`;
	}

	/** Доля факта к плану, % (0–100 с округлением), для полосы и aria. */
	planProgressPercentForUser(userId: number, metricId: KpiNewMetricId): number {
		const t = this.getTriple(userId, metricId);
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return 0;
		}
		const raw = (t.fact / t.plan) * 100;
		return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
	}

	forecastToPlanPercentForUser(userId: number, metricId: KpiNewMetricId): number {
		const t = this.getTriple(userId, metricId);
		if (t.plan == null || t.plan <= 0 || t.forecast == null || t.forecast <= 0) {
			return 0;
		}
		const raw = (t.forecast / t.plan) * 100;
		return Math.round(raw * 10) / 10;
	}

	forecastSegmentClassForUser(userId: number, metricId: KpiNewMetricId): string {
		const t = this.getTriple(userId, metricId);
		if (t.plan == null || t.plan <= 0 || t.forecast == null || t.forecast <= 0) {
			return 'org__member-plan-bar__fill--forecast-warn';
		}
		return (t.forecast / t.plan) * 100 > 100
			? 'org__member-plan-bar__fill--forecast-good'
			: 'org__member-plan-bar__fill--forecast-warn';
	}

	sectionTeamForecastSegmentClass(col: KpiNewSectionColumn, metricId: KpiNewMetricId): string {
		const { planSum, forecastSum } = this.sectionTripleSums(col, metricId);
		if (planSum <= 0 || forecastSum <= 0) {
			return 'org__member-plan-bar__fill--forecast-warn';
		}
		return (forecastSum / planSum) * 100 > 100
			? 'org__member-plan-bar__fill--forecast-good'
			: 'org__member-plan-bar__fill--forecast-warn';
	}

	/** Классы цвета текста прогноза в шапке секции — как {@link sectionTeamForecastSegmentClass}. */
	sectionHeadForecastTextClass(col: KpiNewSectionColumn): Record<string, boolean> {
		const show = this.sectionForecastToPlanRawPercent(col) != null;
		const good =
			show &&
			this.sectionTeamForecastSegmentClass(col, this.rankMetricId) ===
				'org__member-plan-bar__fill--forecast-good';
		return {
			'kpi-new__section-head-fcst--good': good,
			'kpi-new__section-head-fcst--warn': show && !good,
		};
	}

	/** Фон карточки «Компания» — тон по прогнозу (как сегмент полосы), только при split-прогнозе. */
	companyCardForecastSurfaceClass(): Record<string, boolean> {
		if (
			!this.rankMetricDef().showForecastInCompanyHeader ||
			this.metricPlanBarSplitCompany(this.rankMetricId) == null
		) {
			return {};
		}
		const good =
			this.companyForecastSegmentClass(this.rankMetricId) ===
			'org__member-plan-bar__fill--forecast-good';
		return {
			'kpi-new__card-surface--forecast-good': good,
			'kpi-new__card-surface--forecast-warn': !good,
		};
	}

	/** Фон карточки команды (шапка секции). */
	sectionCardForecastSurfaceClass(col: KpiNewSectionColumn): Record<string, boolean> {
		if (
			!this.rankMetricDef().showForecastInCompanyHeader ||
			this.metricPlanBarSplitSection(col, this.rankMetricId) == null
		) {
			return {};
		}
		const good =
			this.sectionTeamForecastSegmentClass(col, this.rankMetricId) ===
			'org__member-plan-bar__fill--forecast-good';
		return {
			'kpi-new__card-surface--forecast-good': good,
			'kpi-new__card-surface--forecast-warn': !good,
		};
	}

	/** Фон карточки сотрудника в колонке. */
	memberCardForecastSurfaceClass(userId: number): Record<string, boolean> {
		if (
			!this.rankMetricDef().showForecastInCompanyHeader ||
			this.metricPlanBarSplitUser(userId, this.rankMetricId) == null
		) {
			return {};
		}
		const good =
			this.forecastSegmentClassForUser(userId, this.rankMetricId) ===
			'org__member-plan-bar__fill--forecast-good';
		return {
			'kpi-new__card-surface--forecast-good': good,
			'kpi-new__card-surface--forecast-warn': !good,
		};
	}

	metricPlanBarSplitUser(userId: number, metricId: KpiNewMetricId): KpiNewPlanBarSplit | null {
		if (!KPI_NEW_METRIC_BY_ID[metricId].useSplitProgressBar) {
			return null;
		}
		const t = this.getTriple(userId, metricId);
		return this.buildPlanBarSplit(t.plan ?? 0, t.fact ?? 0, t.forecast ?? 0);
	}

	metricPlanBarSplitSection(
		col: KpiNewSectionColumn,
		metricId: KpiNewMetricId,
	): KpiNewPlanBarSplit | null {
		if (!KPI_NEW_METRIC_BY_ID[metricId].useSplitProgressBar) {
			return null;
		}
		const sums = this.sectionTripleSums(col, metricId);
		return this.buildPlanBarSplit(sums.planSum, sums.factSum, sums.forecastSum);
	}

	metricPlanBarSplitCompany(metricId: KpiNewMetricId): KpiNewPlanBarSplit | null {
		if (!KPI_NEW_METRIC_BY_ID[metricId].useSplitProgressBar) {
			return null;
		}
		const sums = this.companyTripleSums(metricId);
		return this.buildPlanBarSplit(sums.planSum, sums.factSum, sums.forecastSum);
	}

	sectionAggregateProgressPercent(col: KpiNewSectionColumn, metricId: KpiNewMetricId): number {
		const { planSum, factSum } = this.sectionTripleSums(col, metricId);
		if (planSum <= 0) {
			return 0;
		}
		const raw = (factSum / planSum) * 100;
		return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
	}

	memberBarAriaLabel(userId: number, metricId: KpiNewMetricId): string {
		const name = KPI_NEW_METRIC_BY_ID[metricId].shortBarLabel;
		const factP = this.planProgressPercentForUser(userId, metricId);
		if (this.metricPlanBarSplitUser(userId, metricId) != null) {
			const frc = this.forecastToPlanPercentForUser(userId, metricId);
			return `${name}: факт к плану ${factP}%, прогноз к плану ${frc}%`;
		}
		return `${name}: выполнение плана ${factP}%`;
	}

	sectionTeamBarAriaLabel(col: KpiNewSectionColumn, metricId: KpiNewMetricId): string {
		const name = KPI_NEW_METRIC_BY_ID[metricId].shortBarLabel;
		const factP = this.sectionAggregateProgressPercent(col, metricId);
		const sums = this.sectionTripleSums(col, metricId);
		if (sums.planSum <= 0) {
			return `Команда (${name}): ${factP}%`;
		}
		const raw = (sums.forecastSum / sums.planSum) * 100;
		const frc = Math.round(raw * 10) / 10;
		if (this.metricPlanBarSplitSection(col, metricId) != null) {
			return `Команда (${name}): факт к плану ${factP}%, прогноз ${frc}%`;
		}
		return `Команда (${name}): выполнение ${factP}%`;
	}

	private buildPlanBarSplit(
		plan: number,
		fact: number,
		forecast: number,
	): KpiNewPlanBarSplit | null {
		if (!(plan > 0) || !(forecast > 0)) {
			return null;
		}
		const forecastShareOfPlanPercent = (forecast / plan) * 100;
		let factShareOfForecastPercent = fact > 0 ? (fact / forecast) * 100 : 0;
		factShareOfForecastPercent = Math.min(100, Math.max(0, factShareOfForecastPercent));
		const forecastRemainderPercent = 100 - factShareOfForecastPercent;
		return {
			forecastShareOfPlanPercent,
			factShareOfForecastPercent,
			forecastRemainderPercent,
		};
	}

	formatSectionAggregateFact(col: KpiNewSectionColumn): string {
		if (col.snapshots.length === 0) {
			return '—';
		}
		const { factSum } = this.sectionTripleSums(col, this.rankMetricId);
		return this.salesFactFormatter.format(factSum);
	}

	companyProgressPercent(metricId: KpiNewMetricId): number {
		const { planSum, factSum } = this.companyTripleSums(metricId);
		if (planSum <= 0) {
			return 0;
		}
		const raw = (factSum / planSum) * 100;
		return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
	}

	companyForecastSegmentClass(metricId: KpiNewMetricId): string {
		const { planSum, forecastSum } = this.companyTripleSums(metricId);
		if (planSum <= 0 || forecastSum <= 0) {
			return 'org__member-plan-bar__fill--forecast-warn';
		}
		return (forecastSum / planSum) * 100 > 100
			? 'org__member-plan-bar__fill--forecast-good'
			: 'org__member-plan-bar__fill--forecast-warn';
	}

	companyBarAriaLabel(metricId: KpiNewMetricId): string {
		const title = KPI_NEW_METRIC_BY_ID[metricId].shortBarLabel;
		const factP = this.companyProgressPercent(metricId);
		const sums = this.companyTripleSums(metricId);
		if (sums.planSum <= 0) {
			return `Компания (${title}): ${factP}%`;
		}
		const raw = (sums.forecastSum / sums.planSum) * 100;
		const frc = Math.round(raw * 10) / 10;
		if (this.metricPlanBarSplitCompany(metricId) != null) {
			return `Компания (${title}): факт к плану ${factP}%, прогноз ${frc}%`;
		}
		return `Компания (${title}): выполнение ${factP}%`;
	}

	/** Есть Σплан > 0 по метрике ранжирования — строка «Факт / Прогноз». */
	companyHasPlanForPercentRow(): boolean {
		const { planSum } = this.companyTripleSums(this.rankMetricId);
		return this.kpiValuesByUserId.size > 0 && planSum > 0;
	}

	companyFactToPlanPercentFloor(): number {
		const { planSum, factSum } = this.companyTripleSums(this.rankMetricId);
		const raw = (factSum / planSum) * 100;
		return Math.floor(raw);
	}

	companyForecastToPlanPercentFloor(): number | null {
		const sums = this.companyTripleSums(this.rankMetricId);
		if (!this.rankMetricDef().showForecastInCompanyHeader || sums.forecastSum <= 0) {
			return null;
		}
		const raw = (sums.forecastSum / sums.planSum) * 100;
		return Math.floor(raw);
	}

	formatCompanyPlan(): string {
		if (this.kpiValuesByUserId.size === 0) {
			return '—';
		}
		const { planSum } = this.companyTripleSums(this.rankMetricId);
		return this.salesFactFormatter.format(planSum);
	}

	formatCompanyFact(): string {
		if (this.kpiValuesByUserId.size === 0) {
			return '—';
		}
		const { factSum } = this.companyTripleSums(this.rankMetricId);
		return this.salesFactFormatter.format(factSum);
	}

	formatCompanyForecast(): string {
		if (this.kpiValuesByUserId.size === 0) {
			return '—';
		}
		const { forecastSum } = this.companyTripleSums(this.rankMetricId);
		return this.salesFactFormatter.format(forecastSum);
	}
}
