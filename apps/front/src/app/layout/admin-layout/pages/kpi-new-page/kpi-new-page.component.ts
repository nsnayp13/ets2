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
import { RouterLink } from '@angular/router';
import { catchError, filter, finalize, map } from 'rxjs/operators';
import { EMPTY, of, Subscription } from 'rxjs';
import { DrawerModule } from 'primeng/drawer';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { TooltipModule } from 'primeng/tooltip';
import {
	KPI_ALLOWED_SECTION_IDS,
	KPI_NEW_TEAM_REPORT,
	KPI_PLAN_CORRECTION_RECOMMENDATIONS,
} from './kpi-new-page.query';
import {
	kpiTilesForUserRow,
	kpiTilesFromAggregatedMetrics,
	type KpiNewTileView,
} from './kpi-new-tiles';
import { MANAGER_SALES_PLAN_SNAPSHOTS } from '../kpi-page/manager-sales-plan-snapshots.query';
import type { ManagerSalesPlanSnapshotGql } from '../kpi-page/models';
import { KpiMetricsTableComponent } from '../kpi-page/kpi-metrics-table/kpi-metrics-table.component';
import {
	KpiPlanCorrectionMode,
	ManagerKpiAggregatedReportOutput,
	ManagerKpiMonthlySalesPointOutput,
	ManagerKpiNewSectionUserOutput,
	ManagerKpiNewTeamReportOutput,
	ManagerKpiPlanCorrectionRecommendationsOutput,
	ManagerKpiReportWorkDaysOutput,
	ManagerKpiYearlySalesPlanOutput,
	UserOutput,
} from '@common/back-gql/graphql';
import type { EChartsOption } from 'echarts';
import { NgxEchartsModule } from 'ngx-echarts';
import { environment } from '../../../../../environments/environment';
import {
	emptyMetricRecord,
	KPI_NEW_METRICS,
	KPI_NEW_METRIC_BY_ID,
	pickKpiTriple,
	type KpiNewMetricDefinition,
	type KpiNewMetricId,
	type KpiNewTriple,
} from './kpi-new-metric-registry';
import { KpiAnimatedMetricValueComponent } from './kpi-animated-metric-value.component';

/** Классы сегментов полосы прогноза — см. `kpi-new-page.component.css`. */
const KPI_TW = {
	barForecastGood: 'kpi-new-bar-forecast-good',
	barForecastWarn: 'kpi-new-bar-forecast-warn',
} as const;

/** Прогноз для отображения: 0 — валидно; `null`/NaN/<0 — нет данных (показываем «—»). */
function kpiForecastDisplayable(f: number | null | undefined): f is number {
	return f != null && Number.isFinite(Number(f)) && Number(f) >= 0;
}

/** График коррекции плана: цвета столбцов факта и легенда (совпадают с дашбордом менеджера). */
const KPI_PC_FACT_BELOW_PLAN = '#e30613';
const KPI_PC_FACT_MEETS_PLAN = '#279b52';
const KPI_PC_PLAN_APPROVED_LINE = '#334155';
const KPI_PC_PLAN_RECOMMENDED_LINE = '#64748b';
const KPI_PC_FACT_SALES_LEGEND_COLOR = {
	type: 'linear' as const,
	x: 0,
	y: 0,
	x2: 1,
	y2: 0,
	colorStops: [
		{ offset: 0, color: KPI_PC_FACT_BELOW_PLAN },
		{ offset: 1, color: KPI_PC_FACT_MEETS_PLAN },
	],
};

/** Строка отчёта KPI New — псевдо-снимок из `sections[].users` (`user` + `currentMonth`) для карточек и ранжирования. */
export type KpiNewPageSnapshot = ManagerSalesPlanSnapshotGql;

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
	headUser: UserOutput | null;
	/** Агрегат по секции с бэка (шапка, плитки, drawer «по команде»). */
	teamAggregated: ManagerKpiAggregatedReportOutput;
	/** Годовой план/факт/прогноз по секции — общие продажи (`yearly`). */
	yearlySalesGeneral: ManagerKpiYearlySalesPlanOutput;
	/** Годовой план/факт/прогноз — ТМ Вирксам (`yearlyWirksam`). */
	yearlySalesWirksam: ManagerKpiYearlySalesPlanOutput;
	/** Помесячные продажи YTD (авторы дивизиона плана), для графика. */
	monthlySales: ManagerKpiMonthlySalesPointOutput[];
	snapshots: KpiNewPageSnapshot[];
}

@Component({
	selector: 'ets-kpi-new-page',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		RouterLink,
		DrawerModule,
		ButtonModule,
		SelectModule,
		CheckboxModule,
		TooltipModule,
		NgxEchartsModule,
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
	@ViewChild('companyMonthlyChart', { read: ElementRef })
	private companyMonthlyChart?: ElementRef<HTMLCanvasElement>;
	@ViewChild('companyChartWrap', { read: ElementRef })
	private companyChartWrap?: ElementRef<HTMLElement>;

	private companyChartResizeObs: ResizeObserver | null = null;
	private companyChartRedrawScheduled = false;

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
	/** Сырые секции с бэка — порядок и состав без клиентской сортировки. */
	private lastReportSections: ManagerKpiNewTeamReportOutput['sections'] = [];
	/** Агрегат «Компания» с бэка. */
	private companyAggregated: ManagerKpiAggregatedReportOutput | null = null;
	/** Рабочие дни месяца/года на дату отчёта (только `managerKpiNewTeamReport`). */
	reportWorkDays: ManagerKpiReportWorkDaysOutput | null = null;
	/** Логотип компании — карточка «Компания» и шапка drawer. */
	readonly companyLogoUrl = 'https://siteapi.etsgroup.ru/logo.png';
	/** Годовые продажи по компании — общие (`company.yearly`). */
	companyYearlyGeneral: ManagerKpiYearlySalesPlanOutput | null = null;
	/** Годовые продажи — ТМ Вирксам (`company.yearlyWirksam`). */
	companyYearlyWirksam: ManagerKpiYearlySalesPlanOutput | null = null;
	/** Помесячные продажи YTD по компании (все реализации), для графика. */
	companyMonthlySales: ManagerKpiMonthlySalesPointOutput[] = [];
	/**
	 * Показатели по пользователю: по каждой метрике из {@link KPI_NEW_METRICS} тройка план/факт/прогноз.
	 */
	kpiValuesByUserId = new Map<number, Record<KpiNewMetricId, KpiNewTriple>>();
	/** По какой метрике сортируем столбцы и сотрудников, цифры в шапке карточек и единственная полоса прогресса. */
	rankMetricId: KpiNewMetricId = 'salesMonthly';
	readonly kpiMetricSelectOptions = KPI_NEW_METRICS.map(m => ({ label: m.label, value: m.id }));

	/** Панель «Показывать показатели на плитке»: норма/факт по показателям под полосами прогресса. */
	showKpiTiles = false;

	/** План / факт / прогноз в ₽ на карточках компании, секций и сотрудников. */
	showCardSums = true;

	/** Доска только в компактном режиме (отдельного переключателя нет). */
	readonly compactBoardView = true;

	/** Скрыть полосы прогресса у строк сотрудников в колонках (цифры и подсказки остаются). */
	hideMemberProgressBars = true;

	/**
	 * Кэш плитки (те же значения, что колонка «норма/факт» в таблице drawer),
	 * пересчитывается в {@link applyPageData} / {@link applyRankingOnly}.
	 */
	private readonly kpiTileGridByUserId = new Map<number, KpiNewTileView[]>();
	private readonly kpiTileGridBySectionId = new Map<number, KpiNewTileView[]>();
	private kpiTileGridCompany: KpiNewTileView[] = [];

	sectionColumns: KpiNewSectionColumn[] = [];
	/** Секции, разрешённые бэком (`managerKpiAllowedSectionIds`: глобальное право или свой список + своя секция). */
	private readonly kpiAllowedSectionIds = new Set<number>();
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
	/** Секция колонки KPI (у карточки сотрудника в GraphQL часто нет `section`). */
	drawerEmployeeSectionId: number | null = null;
	/** Шапка drawer для команды — руководитель секции. */
	drawerTeamHeadUser: UserOutput | null = null;
	/** Подзаголовок в шапке drawer при открытии команды (название секции). */
	drawerSectionTitle = '';
	selectedEmployeeUserId: number | null = null;
	/** Выбранная секция для сводной таблицы KPI команды (шапка столбца). */
	selectedTeamSectionId: number | null = null;
	detailSnapshot: ManagerSalesPlanSnapshotGql | null = null;
	detailLoading = false;

	/** Раскрыт интерактивный график план/факт по месяцам (календарный год) в drawer. */
	drawerChartsExpanded = false;
	/** Опции ECharts для drawer: факт, утверждённый план (сплошная линия), рекомендованный план (пунктир с текущего месяца). */
	drawerSalesChartOptions: EChartsOption | null = null;

	planCorrectionLoading = false;
	planCorrectionError: string | null = null;
	planCorrectionResult: ManagerKpiPlanCorrectionRecommendationsOutput | null = null;
	private planCorrectionLoadedKey: string | null = null;
	private planCorrectionQuerySub: Subscription | null = null;

	private readonly salesFactFormatter = new Intl.NumberFormat('ru-RU', {
		maximumFractionDigits: 0,
	});

	/** Псевдо userId псевдо-снимка «Компания» в drawer (отрицательный, не пересекается с реальными id). */
	private readonly companyKpiPseudoSectionId = 9_000_001;

	/** Интервал фонового обновления отчёта на странице. */
	private static readonly POLL_INTERVAL_MS = 10 * 60 * 1000;

	ngOnInit(): void {
		this.apollo
			.query<{ managerKpiAllowedSectionIds: number[] }>({
				query: KPI_ALLOWED_SECTION_IDS,
				fetchPolicy: 'network-only',
			})
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				map(r => r.data?.managerKpiAllowedSectionIds ?? []),
				catchError(() => of([] as number[])),
			)
			.subscribe(ids => {
				this.kpiAllowedSectionIds.clear();
				for (const id of ids) {
					if (Number.isFinite(id)) {
						this.kpiAllowedSectionIds.add(id);
					}
				}
				this.cdr.markForCheck();
			});

		this.apollo
			.watchQuery<{ managerKpiNewTeamReport: ManagerKpiNewTeamReportOutput }>({
				query: KPI_NEW_TEAM_REPORT,
				variables: { filter: null },
				fetchPolicy: 'network-only',
				pollInterval: KpiNewPageComponent.POLL_INTERVAL_MS,
			})
			.valueChanges.pipe(
				takeUntilDestroyed(this.destroyRef),
				filter((r): r is typeof r & { data: { managerKpiNewTeamReport: ManagerKpiNewTeamReportOutput } } =>
					!r.loading && r.data != null,
				),
				map(r => r.data.managerKpiNewTeamReport),
				catchError(() => {
					if (this.reportRows.length === 0) {
						this.error = 'Не удалось загрузить managerKpiNewTeamReport.';
						this.loading = false;
					}
					return EMPTY;
				}),
			)
			.subscribe({
				next: payload => {
					const isRefresh = this.reportRows.length > 0;
					this.applyPageData(payload, { animateLayout: isRefresh });
					this.loading = false;
					this.error = null;
					this.cdr.markForCheck();
				},
			});
	}

	ngOnDestroy(): void {
		this.stopColumnsAutoScroll();
		this.columnsViewportEl = null;
		this.companyChartResizeObs?.disconnect();
		this.companyChartResizeObs = null;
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
		payload: ManagerKpiNewTeamReportOutput,
		options?: { animateLayout?: boolean },
	): void {
		const animateLayout =
			options?.animateLayout === true && this.reportRows.length > 0;
		const root = this.kpiRoot?.nativeElement ?? null;
		const prevRects =
			animateLayout && root != null ? this.captureFlipRects(root) : null;

		this.companyAggregated = payload.company.currentMonth;
		this.reportWorkDays = payload.reportWorkDays;
		this.companyYearlyGeneral = payload.company.yearly;
		this.companyYearlyWirksam = payload.company.yearlyWirksam;
		this.companyMonthlySales = payload.company.monthly ?? [];
		if (this.companyMonthlySales.length === 0) {
			this.companyChartResizeObs?.disconnect();
			this.companyChartResizeObs = null;
		}
		this.lastReportSections = payload.sections;
		this.reportRows = this.flattenSectionUsersToSnapshots(payload.sections);
		const map = new Map<number, Record<KpiNewMetricId, KpiNewTriple>>();
		for (const row of this.reportRows) {
			const rec = emptyMetricRecord();
			for (const m of KPI_NEW_METRICS) {
				rec[m.id] = pickKpiTriple(row.kpiBase, m.id);
			}
			map.set(row.userId, rec);
		}
		this.kpiValuesByUserId = map;

		const columnsAll = this.buildSectionColumnsFromApi().map(col => ({
			...col,
			snapshots: this.sortSnapshotsByRankMetric(col.snapshots),
		}));
		this.sectionColumns = this.sortSectionColumnsByRankMetric(columnsAll);
		this.rebuildKpiTileCache();

		if (prevRects != null && prevRects.size > 0 && root != null) {
			this.cdr.detectChanges();
			this.scheduleLayoutFlip(root, prevRects);
		}

		window.setTimeout(() => this.scheduleCompanyMonthlyChartRedraw(), 0);

		this.maybeRefreshPlanCorrectionAfterReportUpdate();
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

		const columnsAll = this.buildSectionColumnsFromApi().map(col => ({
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
			this.kpiTileGridBySectionId.set(
				col.sectionId,
				kpiTilesFromAggregatedMetrics(col.teamAggregated.kpiMetrics),
			);
		}
		this.kpiTileGridCompany = kpiTilesFromAggregatedMetrics(
			this.companyAggregated?.kpiMetrics,
		);
	}

	onRankMetricIdChange(id: KpiNewMetricId): void {
		this.rankMetricId = id;
		this.applyRankingOnly({ animateLayout: this.sectionColumns.length > 0 });
	}

	rankMetricDef(): KpiNewMetricDefinition {
		return KPI_NEW_METRIC_BY_ID[this.rankMetricId];
	}

	/**
	 * Годовой план/факт/прогноз в UI по {@link rankMetricId}: общий `yearly` или ТМ `yearlyWirksam`.
	 */
	effectiveCompanyYearly(): ManagerKpiYearlySalesPlanOutput | null {
		return this.rankMetricId === 'stmSalesMonthly'
			? this.companyYearlyWirksam
			: this.companyYearlyGeneral;
	}

	effectiveSectionYearly(col: KpiNewSectionColumn): ManagerKpiYearlySalesPlanOutput {
		return this.rankMetricId === 'stmSalesMonthly' ? col.yearlySalesWirksam : col.yearlySalesGeneral;
	}

	/** Для боковой панели: с бэка пришёл хотя бы один годовой блок компании. */
	companyYearlyPayloadPresent(): boolean {
		return this.companyYearlyGeneral != null || this.companyYearlyWirksam != null;
	}

	drawerYearlyRankTitle(): string {
		return this.rankMetricDef().drawerYearlyRankTitle;
	}

	/** Заголовок блока годовых цифр компании в боковой панели (при раскомментировании разметки). */
	companyYearlyAsideBlockTitle(): string {
		return `${this.rankMetricDef().yearlyPopoverTitle}, компания`;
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

	/** Есть план > 0 по выбранной метрике — блок факт/прогноз на карточке сотрудника. */
	memberHasPlanForPercentRow(userId: number): boolean {
		const t = this.getTriple(userId, this.rankMetricId);
		return (t.plan ?? 0) > 0;
	}

	/** % факт/план по менеджеру (как {@link sectionFactToPlanRawPercent} для секции). */
	memberFactToPlanRawPercent(userId: number): number | null {
		const t = this.getTriple(userId, this.rankMetricId);
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return null;
		}
		return (t.fact / t.plan) * 100;
	}

	/** % прогноз/план по менеджеру. */
	memberForecastToPlanRawPercent(userId: number): number | null {
		const t = this.getTriple(userId, this.rankMetricId);
		if (
			!this.rankMetricDef().showForecastInCompanyHeader ||
			t.plan == null ||
			t.plan <= 0 ||
			!kpiForecastDisplayable(t.forecast)
		) {
			return null;
		}
		return (t.forecast / t.plan) * 100;
	}

	/** Сумма прогноза по метрике ранжирования (карточка сотрудника). */
	memberForecastSumNumber(userId: number): number | null {
		return this.getTriple(userId, this.rankMetricId).forecast;
	}

	/** Цвет подписи прогноза в месячном блоке карточки сотрудника. */
	memberHeadForecastTextClass(userId: number): Record<string, boolean> {
		const show = this.memberForecastToPlanRawPercent(userId) != null;
		const good =
			show &&
			this.forecastSegmentClassForUser(userId, this.rankMetricId) === KPI_TW.barForecastGood;
		return {
			'kpi-new-text-green': good,
			'kpi-new-text-warn': show && !good,
		};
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
			!kpiForecastDisplayable(sums.forecastSum)
		) {
			return null;
		}
		return (sums.forecastSum / sums.planSum) * 100;
	}

	/** Годовой план (выбранная метрика) у компании: есть числовой план > 0. */
	companyYearlyHasPlan(): boolean {
		const y = this.effectiveCompanyYearly();
		if (y == null) {
			return false;
		}
		const p = y.planAmount;
		return p != null && Number.isFinite(Number(p)) && Number(p) > 0;
	}

	companyYearlyFactToPlanRawPercent(): number | null {
		const y = this.effectiveCompanyYearly();
		if (!this.companyYearlyHasPlan() || y == null) {
			return null;
		}
		const plan = y.planAmount ?? 0;
		const fact = y.factAmount;
		return (fact / plan) * 100;
	}

	companyYearlyForecastToPlanRawPercent(): number | null {
		const y = this.effectiveCompanyYearly();
		if (!this.companyYearlyHasPlan() || y == null) {
			return null;
		}
		if (!this.rankMetricDef().showForecastInCompanyHeader) {
			return null;
		}
		const plan = y.planAmount ?? 0;
		const forecast = y.forecastAmount;
		if (plan <= 0 || !kpiForecastDisplayable(forecast)) {
			return null;
		}
		return (forecast / plan) * 100;
	}

	/** Всплывашка на годовой блок (проценты + полоса) у карточки «Компания». */
	companyYearlyCardBlockTooltip(): string {
		const y = this.effectiveCompanyYearly();
		if (!this.companyYearlyHasPlan() || y == null) {
			return '';
		}
		const plan = y.planAmount ?? 0;
		const fact = y.factAmount;
		const forecast = y.forecastAmount;
		const exec =
			plan <= 0 ? '—' : this.formatFactToPlanPercentLabel(fact, plan);
		const fc =
			plan <= 0 || !kpiForecastDisplayable(forecast)
				? '—'
				: this.formatFactToPlanPercentLabel(forecast, plan);
		let s = `${this.rankMetricDef().yearlyPopoverTitle}\nФакт выполнения: ${exec}`;
		if (this.rankMetricDef().showForecastInCompanyHeader) {
			s += `\nПрогноз: ${fc}`;
		}
		return s;
	}

	companyYearlyPlanBarSplit(): KpiNewPlanBarSplit | null {
		const y = this.effectiveCompanyYearly();
		if (!this.companyYearlyHasPlan() || y == null) {
			return null;
		}
		const plan = y.planAmount ?? 0;
		return this.buildPlanBarSplit(plan, y.factAmount, y.forecastAmount);
	}

	companyYearlyProgressPercent(): number {
		const y = this.effectiveCompanyYearly();
		if (!this.companyYearlyHasPlan() || y == null) {
			return 0;
		}
		const plan = y.planAmount ?? 0;
		const fact = y.factAmount;
		const raw = (fact / plan) * 100;
		return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
	}

	companyYearlyForecastSegmentClass(): string {
		const y = this.effectiveCompanyYearly();
		if (!this.companyYearlyHasPlan() || y == null) {
			return KPI_TW.barForecastWarn;
		}
		const plan = y.planAmount ?? 0;
		const forecast = y.forecastAmount;
		if (plan <= 0 || !kpiForecastDisplayable(forecast)) {
			return KPI_TW.barForecastWarn;
		}
		return (forecast / plan) * 100 > 100 ? KPI_TW.barForecastGood : KPI_TW.barForecastWarn;
	}

	companyYearlyBarAriaLabel(): string {
		const name = this.rankMetricDef().yearlyBarAriaMetricName;
		const y = this.effectiveCompanyYearly();
		if (!this.companyYearlyHasPlan() || y == null) {
			return name;
		}
		const plan = y.planAmount ?? 0;
		const forecast = y.forecastAmount;
		const factP = this.companyYearlyProgressPercent();
		if (
			this.rankMetricDef().showForecastInCompanyHeader &&
			plan > 0 &&
			kpiForecastDisplayable(forecast)
		) {
			const frc = Math.round(((forecast / plan) * 100) * 10) / 10;
			return `${name}: факт к плану ${factP}%, прогноз к плану ${frc}%`;
		}
		return `${name}: выполнение ${factP}%`;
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
			!kpiForecastDisplayable(sums.forecastSum)
		) {
			return null;
		}
		return (sums.forecastSum / sums.planSum) * 100;
	}

	sectionTripleSums(
		col: KpiNewSectionColumn,
		metricId: KpiNewMetricId,
	): { planSum: number; factSum: number; forecastSum: number } {
		const t = pickKpiTriple(col.teamAggregated.kpiBase, metricId);
		return {
			planSum: t.plan ?? 0,
			factSum: t.fact ?? 0,
			forecastSum: t.forecast ?? 0,
		};
	}

	companyTripleSums(metricId: KpiNewMetricId): {
		planSum: number;
		factSum: number;
		forecastSum: number;
	} {
		if (this.companyAggregated == null) {
			return { planSum: 0, factSum: 0, forecastSum: 0 };
		}
		const t = pickKpiTriple(this.companyAggregated.kpiBase, metricId);
		return {
			planSum: t.plan ?? 0,
			factSum: t.fact ?? 0,
			forecastSum: t.forecast ?? 0,
		};
	}

	/** Колонки секций из ответа `managerKpiNewTeamReport.sections` (порядок как на бэке). */
	private buildSectionColumnsFromApi(): KpiNewSectionColumn[] {
		return this.lastReportSections.map(s => ({
			sectionId: s.sectionId,
			title: s.sectionTitle.trim() || `Секция ${s.sectionId}`,
			headUser: s.headUser ?? null,
			teamAggregated: s.currentMonth,
			yearlySalesGeneral: s.yearly,
			yearlySalesWirksam: s.yearlyWirksam,
			monthlySales: s.monthly ?? [],
			snapshots: s.users.map(u => this.sectionUserRowToSnapshot(u)),
		}));
	}

	private flattenSectionUsersToSnapshots(
		sections: ManagerKpiNewTeamReportOutput['sections'],
	): KpiNewPageSnapshot[] {
		const rows: KpiNewPageSnapshot[] = [];
		for (const s of sections) {
			for (const u of s.users) {
				rows.push(this.sectionUserRowToSnapshot(u));
			}
		}
		return rows;
	}

	private canViewSectionAbsoluteSums(sectionId: number): boolean {
		return this.kpiAllowedSectionIds.has(sectionId);
	}

	canOpenTeamDrawer(sectionId: number): boolean {
		return this.canViewSectionAbsoluteSums(sectionId);
	}

	canOpenEmployeeDrawer(_userId: number, sectionId: number): boolean {
		return this.canViewSectionAbsoluteSums(sectionId);
	}

	canShowSectionAbsoluteSums(sectionId: number): boolean {
		return this.canViewSectionAbsoluteSums(sectionId);
	}

	canShowEmployeeAbsoluteSums(sectionId: number): boolean {
		return this.canViewSectionAbsoluteSums(sectionId);
	}

	private sectionUserRowToSnapshot(u: ManagerKpiNewSectionUserOutput): KpiNewPageSnapshot {
		return {
			__typename: 'ManagerSalesPlanSnapshotOutput',
			userId: u.user.id,
			kpiBase: u.currentMonth.kpiBase,
			kpiMetrics: u.currentMonth.kpiMetrics,
			manager: u.user,
		} as KpiNewPageSnapshot;
	}

	/** Подпись для screen readers: месяц и сумма по каждой точке. */
	companyMonthlyChartAriaLabel(): string {
		if (this.companyMonthlySales.length === 0) {
			return 'Нет данных по месяцам';
		}
		const sorted = [...this.companyMonthlySales].sort((a, b) => a.month.localeCompare(b.month));
		const series = sorted
			.map(p => `${this.formatChartMonthLabel(p.month)}: ${this.formatRub(p.sum)} ₽`)
			.join('; ');
		if (this.rankMetricId === 'stmSalesMonthly') {
			return `${series}. Помесячные суммы — общие продажи компании, не ТМ Вирксам.`;
		}
		return series;
	}

	private scheduleCompanyMonthlyChartRedraw(): void {
		if (this.companyChartRedrawScheduled) {
			return;
		}
		this.companyChartRedrawScheduled = true;
		requestAnimationFrame(() => {
			this.companyChartRedrawScheduled = false;
			this.drawCompanyMonthlySalesChart();
		});
	}

	private ensureCompanyChartResizeObserver(wrap: HTMLElement): void {
		if (this.companyChartResizeObs != null || typeof ResizeObserver === 'undefined') {
			return;
		}
		this.companyChartResizeObs = new ResizeObserver(() => {
			this.scheduleCompanyMonthlyChartRedraw();
		});
		this.companyChartResizeObs.observe(wrap);
	}

	/**
	 * Цвет столбца «факт» по той же логике, что сегменты полосы KPI:
	 * зелёный — не хуже плана (факт ≥ план), красный — ниже плана при ненулевом плане,
	 * серый — как трек полосы (`--kpi-new-bar-track`), если сравнивать с планом нельзя (план ≤ 0).
	 */
	private drawerFactBarColorForPlan(plan: number, fact: number): string {
		const p = Number(plan);
		const f = Number(fact);
		if (!Number.isFinite(p) || p <= 0) {
			return '#cbd5e1';
		}
		if (!Number.isFinite(f)) {
			return '#cbd5e1';
		}
		return f >= p ? KPI_PC_FACT_MEETS_PLAN : KPI_PC_FACT_BELOW_PLAN;
	}

	/**
	 * Цвет столбца «факт» для одного месяца: в **текущем** месяце отчёта — как сегмент **прогноза**
	 * на полосе KPI ({@link forecastSegmentClassForUser} / {@link sectionTeamForecastSegmentClass});
	 * в остальных — как выполнение факта к утверждённому плану месяца.
	 */
	private drawerFactBarColorForChartRow(r: {
		monthIndex0: number;
		approvedMonthlyPlan?: number | null;
		factSales?: number | null;
	}): string {
		const pc = this.planCorrectionResult;
		const cur = pc?.currentMonthIndex0;
		const isCurrentReportMonth =
			cur != null && cur >= 0 && cur < 12 && r.monthIndex0 === cur;
		if (isCurrentReportMonth) {
			return this.drawerCurrentMonthBarForecastFillColor();
		}
		return this.drawerFactBarColorForPlan(Number(r.approvedMonthlyPlan ?? 0), Number(r.factSales ?? 0));
	}

	/** Зелёный/красный сегмента прогноза на полосе; серый трек, если прогноза нет. */
	private drawerCurrentMonthBarForecastFillColor(): string {
		const mid = this.rankMetricId;
		if (this.detailDrawerMode === 'employee' && this.selectedEmployeeUserId != null) {
			const t = this.getTriple(this.selectedEmployeeUserId, mid);
			if (t.plan == null || t.plan <= 0 || !kpiForecastDisplayable(t.forecast)) {
				return '#cbd5e1';
			}
			return (t.forecast / t.plan) * 100 > 100 ? KPI_PC_FACT_MEETS_PLAN : KPI_PC_FACT_BELOW_PLAN;
		}
		if (this.detailDrawerMode === 'team' && this.selectedTeamSectionId != null) {
			const col = this.sectionColumns.find(c => c.sectionId === this.selectedTeamSectionId);
			if (col == null) {
				return '#cbd5e1';
			}
			const { planSum, forecastSum } = this.sectionTripleSums(col, mid);
			if (planSum <= 0 || !kpiForecastDisplayable(forecastSum)) {
				return '#cbd5e1';
			}
			return (forecastSum / planSum) * 100 > 100 ? KPI_PC_FACT_MEETS_PLAN : KPI_PC_FACT_BELOW_PLAN;
		}
		return '#cbd5e1';
	}

	private rebuildDrawerSalesChartOptions(): void {
		const pc = this.planCorrectionResult;
		const rows = pc?.rows;
		if (!rows?.length) {
			this.drawerSalesChartOptions = null;
			return;
		}
		const sorted = [...rows].sort((a, b) => a.monthIndex0 - b.monthIndex0);
		const categories = sorted.map(r => this.formatPlanCorrectionChartMonthShort(r.monthKey));
		/** Линия плана только в месяцах с ненулевым утверждённым планом; иначе разрыв (`connectNulls: false`). */
		const planLineData: Array<number | null> = sorted.map(r => {
			const p = Math.round(r.approvedMonthlyPlan ?? 0);
			return p > 0 ? p : null;
		});
		const hasApprovedPlanAnyMonth = planLineData.some(v => v != null);
		const curIdx = pc!.currentMonthIndex0;
		const hasFuturePlanMonths = sorted.some(r => !r.isFixed);
		/** Пунктир: будущие месяцы — `recommendedMonthlyPlan`; точка на текущем зафиксированном месяце — стык со сплошной линией. */
		const recommendedLineData: Array<number | null> = hasFuturePlanMonths
			? sorted.map(r => {
					if (!r.isFixed) {
						return Math.round(r.recommendedMonthlyPlan ?? 0);
					}
					if (curIdx >= 0 && curIdx < 12 && r.monthIndex0 === curIdx) {
						return Math.round(r.recommendedMonthlyPlan ?? 0);
					}
					return null;
				})
			: [];
		const hasRecommendedPlanLine =
			hasFuturePlanMonths && recommendedLineData.some(v => v != null);
		const factBarData = sorted.map(r => {
			const fact = r.factSales ?? 0;
			return {
				value: Math.round(fact),
				itemStyle: { color: this.drawerFactBarColorForChartRow(r) },
			};
		});
		const rub = (v: number) => `${this.formatRub(v)} ₽`;
		const drawerCurrentMonthForecastAmount = (): number | null => {
			const mid = this.rankMetricId;
			if (this.detailDrawerMode === 'employee' && this.selectedEmployeeUserId != null) {
				const t = this.getTriple(this.selectedEmployeeUserId, mid);
				return kpiForecastDisplayable(t.forecast) ? Number(t.forecast) : null;
			}
			if (this.detailDrawerMode === 'team' && this.selectedTeamSectionId != null) {
				const col = this.sectionColumns.find(c => c.sectionId === this.selectedTeamSectionId);
				if (col == null) {
					return null;
				}
				const { forecastSum } = this.sectionTripleSums(col, mid);
				return kpiForecastDisplayable(forecastSum) ? Number(forecastSum) : null;
			}
			return null;
		};

		const tooltipFormatter = (params: unknown): string => {
			const arr = Array.isArray(params) ? params : [params];
			if (arr.length === 0) {
				return '';
			}
			const lead = arr[0] as {
				dataIndex?: number;
				axisValueLabel?: string;
				axisValue?: string;
			};
			const idx = lead.dataIndex ?? 0;
			const row = sorted[idx];
			const head = String(lead.axisValueLabel ?? lead.axisValue ?? '');
			if (row == null) {
				return `<div style="font-size:12px;line-height:1.45">${head}</div>`;
			}
			const plan = Math.round(row.approvedMonthlyPlan ?? 0);
			const fact = Math.round(row.factSales ?? 0);
			const rec = Math.round(row.recommendedMonthlyPlan ?? 0);
			const daily = Math.round(row.recommendedDailyPlan ?? 0);
			const wd =
				row.workDaysInMonth != null && Number.isFinite(Number(row.workDaysInMonth))
					? Math.round(Number(row.workDaysInMonth))
					: null;
			const isCurrentReportMonth = curIdx >= 0 && curIdx < 12 && row.monthIndex0 === curIdx;
			const forecastAmount = isCurrentReportMonth ? drawerCurrentMonthForecastAmount() : null;
			const lines =
				row.isFixed === true
					? [
							`Утверждённый план: ${plan > 0 ? rub(plan) : '—'}`,
							`Факт продаж: ${rub(fact)}`,
							`Выполнение плана: ${
								plan > 0 ? this.formatFactToPlanPercentLabel(fact, plan) : '—'
							}`,
							`Рабочих дней в месяце: ${wd != null ? String(wd) : '—'}`,
							...(forecastAmount != null
								? [
										`Прогноз выполнения плана (сумма): ${rub(forecastAmount)}`,
										`Прогноз выполнения плана (%): ${
											plan > 0
												? this.formatFactToPlanPercentLabel(forecastAmount, plan)
												: '—'
										}`,
									]
								: []),
						]
					: [
							`Рекомендованный план: ${rub(rec)}`,
							`Рабочих дней в месяце: ${wd != null ? String(wd) : '—'}`,
							`Рекомендованный дневной план: ${rub(daily)}`,
						];
			return `<div style="font-size:12px;line-height:1.45">${head}<br/>${lines.join('<br/>')}</div>`;
		};

		const series: EChartsOption['series'] = [
			{
				name: 'Факт продаж',
				type: 'bar',
				barMaxWidth: 22,
				data: factBarData,
				z: 1,
				emphasis: { focus: 'series' },
			},
		];
		const legendData: Array<
			| string
			| {
					name: string;
					itemStyle?: { color: typeof KPI_PC_FACT_SALES_LEGEND_COLOR };
			  }
		> = [{ name: 'Факт продаж', itemStyle: { color: KPI_PC_FACT_SALES_LEGEND_COLOR } }];
		if (hasApprovedPlanAnyMonth) {
			legendData.push('Утверждённый план');
			series.push({
				name: 'Утверждённый план',
				type: 'line',
				smooth: true,
				connectNulls: false,
				symbol: 'circle',
				symbolSize: 7,
				lineStyle: { width: 2, color: KPI_PC_PLAN_APPROVED_LINE, type: 'solid' },
				itemStyle: { color: KPI_PC_PLAN_APPROVED_LINE },
				data: planLineData,
				z: 4,
				emphasis: { focus: 'series' },
			});
		}
		if (hasRecommendedPlanLine) {
			legendData.push('Рекомендованный план');
			series.push({
				name: 'Рекомендованный план',
				type: 'line',
				smooth: true,
				connectNulls: false,
				symbol: 'circle',
				symbolSize: 7,
				lineStyle: { width: 2, color: KPI_PC_PLAN_RECOMMENDED_LINE, type: 'dashed' },
				itemStyle: { color: KPI_PC_PLAN_RECOMMENDED_LINE },
				data: recommendedLineData,
				z: 3,
				emphasis: { focus: 'series' },
			});
		}

		const legendRows = Math.ceil(legendData.length / 2);
		const gridTop = 28 + Math.min(legendRows, 3) * 16;

		this.drawerSalesChartOptions = {
			animationDurationUpdate: 280,
			tooltip: {
				trigger: 'axis',
				axisPointer: { type: 'cross', crossStyle: { color: '#64748b' } },
				formatter: tooltipFormatter,
			},
			legend: {
				data: legendData,
				top: 0,
				textStyle: { fontSize: 11, color: '#475569' },
			},
			grid: { left: 52, right: 14, top: gridTop, bottom: 28 },
			xAxis: {
				type: 'category',
				data: categories,
				axisLabel: { fontSize: 10, color: '#64748b', interval: 0, rotate: 0 },
				axisPointer: { type: 'shadow' },
			},
			yAxis: {
				type: 'value',
				axisLabel: {
					fontSize: 10,
					color: '#64748b',
					formatter: (v: number) => this.formatChartAxisRub(v),
				},
				splitLine: { lineStyle: { color: '#e2e8f0' } },
			},
			series,
		};
	}

	private formatPlanCorrectionChartMonthShort(monthKey: string): string {
		const d = new Date(`${monthKey}-01T12:00:00`);
		if (Number.isNaN(d.getTime())) {
			return monthKey.length >= 7 ? monthKey.slice(5, 7) : monthKey;
		}
		return d.toLocaleDateString('ru-RU', { month: 'short' });
	}

	/** Загрузка рекомендаций по плану при открытии drawer (сотрудник/команда) или «Показать графики» (один запрос на ключ). */
	private ensurePlanCorrectionLoadedForCurrentDrawer(): void {
		const key = this.planCorrectionRequestKey();
		if (key == null) {
			this.planCorrectionError =
				'Не удалось запросить рекомендации: у сотрудника нет секции или не выбрана команда.';
			this.planCorrectionResult = null;
			this.planCorrectionLoadedKey = null;
			this.drawerSalesChartOptions = null;
			this.cdr.markForCheck();
			return;
		}
		this.planCorrectionError = null;
		if (this.planCorrectionLoadedKey === key && this.planCorrectionResult != null) {
			this.rebuildDrawerSalesChartOptions();
			this.cdr.markForCheck();
			return;
		}
		this.fetchPlanCorrectionRecommendations(key);
	}

	toggleDrawerChartsExpanded(): void {
		this.drawerChartsExpanded = !this.drawerChartsExpanded;
		if (!this.drawerChartsExpanded) {
			this.drawerSalesChartOptions = null;
			this.cdr.markForCheck();
			return;
		}
		this.ensurePlanCorrectionLoadedForCurrentDrawer();
		this.cdr.markForCheck();
	}

	drawerMonthlySalesChartTitle(): string {
		const y = this.kpiReportCalendarYear();
		if (this.detailDrawerMode === 'employee' && this.drawerEmployeeUser) {
			const name = this.userDisplayName(this.drawerEmployeeUser).trim();
			return name
				? `План и факт продаж по месяцам, ${y} г. — ${name}`
				: `План и факт продаж по месяцам, ${y} г.`;
		}
		if (this.detailDrawerMode === 'team') {
			const sec = this.drawerSectionTitle.trim();
			return sec
				? `План и факт продаж по месяцам, ${y} г. — ${sec}`
				: `План и факт продаж по месяцам, ${y} г.`;
		}
		return `План и факт продаж по месяцам, ${y} г.`;
	}

	drawerSalesChartAriaLabel(): string {
		const rows = this.planCorrectionResult?.rows;
		if (!rows?.length) {
			return 'Нет данных по месяцам';
		}
		const sorted = [...rows].sort((a, b) => a.monthIndex0 - b.monthIndex0);
		return sorted
			.map(r => {
				const m = this.formatPlanCorrectionMonthLabel(r.monthKey);
				const fact = `${this.formatRub(r.factSales)} ₽`;
				if (r.isFixed === true) {
					const plan = `${this.formatRub(r.approvedMonthlyPlan)} ₽`;
					return `${m}: факт ${fact}, утверждённый план ${plan}`;
				}
				const rec = `${this.formatRub(r.recommendedMonthlyPlan)} ₽`;
				const daily = `${this.formatRub(r.recommendedDailyPlan)} ₽`;
				const wd =
					r.workDaysInMonth != null && Number.isFinite(Number(r.workDaysInMonth))
						? String(Math.round(Number(r.workDaysInMonth)))
						: '—';
				return `${m}: факт ${fact}, рекоменд. план ${rec}, раб. дней ${wd}, рекоменд. дневной ${daily}`;
			})
			.join('; ');
	}

	private formatChartMonthLabel(iso: string): string {
		const d = new Date(`${iso}T12:00:00`);
		if (Number.isNaN(d.getTime())) {
			return iso.length >= 7 ? iso.slice(0, 7) : iso;
		}
		return d.toLocaleDateString('ru-RU', { month: 'short' });
	}

	private formatChartAxisRub(n: number): string {
		if (!Number.isFinite(n) || n <= 0) {
			return '0';
		}
		if (n >= 1_000_000) {
			const m = n / 1_000_000;
			const s = Number.isInteger(m) ? String(m) : m.toFixed(1).replace('.', ',');
			return `${s} млн`;
		}
		if (n >= 1000) {
			return `${Math.round(n / 1000)} тыс`;
		}
		return String(Math.round(n));
	}

	private drawCompanyMonthlySalesChart(): void {
		const canvas = this.companyMonthlyChart?.nativeElement;
		const wrap = this.companyChartWrap?.nativeElement;
		this.drawMonthlySalesBarChart(canvas, wrap, this.companyMonthlySales, el =>
			this.ensureCompanyChartResizeObserver(el),
		);
	}

	/** Canvas-график продаж по месяцам YTD для карточки «Компания» (aside). */
	private drawMonthlySalesBarChart(
		canvas: HTMLCanvasElement | undefined | null,
		wrap: HTMLElement | undefined | null,
		series: ReadonlyArray<Pick<ManagerKpiMonthlySalesPointOutput, 'month' | 'sum'>>,
		ensureResizeObserver?: (wrap: HTMLElement) => void,
	): void {
		if (!canvas || !wrap || series.length === 0) {
			return;
		}

		ensureResizeObserver?.(wrap);

		const sorted = [...series].sort((a, b) => a.month.localeCompare(b.month));
		const sums = sorted.map(p => p.sum);
		const maxVal = Math.max(...sums, 1);

		const cssH = 168;
		let cssW = wrap.clientWidth;
		if (cssW < 120) {
			cssW = 120;
		}

		const dpr = Math.min(2, window.devicePixelRatio || 1);
		canvas.style.width = `${cssW}px`;
		canvas.style.height = `${cssH}px`;
		canvas.width = Math.floor(cssW * dpr);
		canvas.height = Math.floor(cssH * dpr);

		const ctx = canvas.getContext('2d');
		if (!ctx) {
			return;
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, cssW, cssH);

		const padL = 48;
		const padR = 10;
		const padT = 8;
		const padB = 26;
		const chartW = Math.max(20, cssW - padL - padR);
		const chartH = cssH - padT - padB;
		const n = sorted.length;

		ctx.fillStyle = '#f8fafc';
		ctx.fillRect(padL, padT, chartW, chartH);

		ctx.strokeStyle = '#c5d4e3';
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(padL, padT);
		ctx.lineTo(padL, padT + chartH);
		ctx.lineTo(padL + chartW, padT + chartH);
		ctx.stroke();

		ctx.fillStyle = '#5a6d7e';
		ctx.font = '600 10px system-ui,Segoe UI,sans-serif';
		ctx.textAlign = 'right';
		ctx.textBaseline = 'middle';
		ctx.fillText(this.formatChartAxisRub(maxVal), padL - 6, padT + 4);
		ctx.textBaseline = 'bottom';
		ctx.fillText('0', padL - 6, padT + chartH + 2);

		const barSlot = chartW / n;
		const barW = Math.max(3, Math.min(28, barSlot * 0.55));

		ctx.fillStyle = '#2f6fad';
		for (let i = 0; i < n; i++) {
			const sh = (sums[i] / maxVal) * chartH;
			const x = padL + i * barSlot + (barSlot - barW) / 2;
			const y = padT + chartH - sh;
			ctx.fillRect(x, y, barW, sh);
		}

		ctx.fillStyle = '#3d5266';
		ctx.font = '600 9px system-ui,Segoe UI,sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		for (let i = 0; i < n; i++) {
			const cx = padL + i * barSlot + barSlot / 2;
			ctx.fillText(this.formatChartMonthLabel(sorted[i].month), cx, padT + chartH + 4);
		}
	}

	formatRub(n: number): string {
		return this.salesFactFormatter.format(Math.round(n));
	}

	formatYearlyPercent(n: number | null | undefined): string {
		if (n == null || !Number.isFinite(Number(n))) {
			return '—';
		}
		return `${Math.round(Number(n))}%`;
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
	columnManagerUser(m: UserOutput | null | undefined): UserOutput | null {
		if (!m) {
			return null;
		}
		return this.snapshotManagerToUserOutput(m);
	}

	private snapshotManagerToUserOutput(m: UserOutput): UserOutput {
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

	onEmployeeCardClick(
		userId: number,
		user: UserOutput,
		sectionTitle: string,
		sectionId: number,
	): void {
		if (!this.canOpenEmployeeDrawer(userId, sectionId)) {
			return;
		}
		this.selectedCompanyKpi = false;
		this.selectedTeamSectionId = null;
		this.selectedEmployeeUserId = userId;
		this.detailDrawerMode = 'employee';
		this.drawerEmployeeUser = user;
		this.drawerEmployeeSectionId = sectionId;
		this.drawerTeamHeadUser = null;
		this.drawerSectionTitle = sectionTitle.trim();
		this.detailDrawerTitle = this.userDisplayName(user).trim() || `Сотрудник ${userId}`;
		this.detailDrawerVisible = true;
		this.loadEmployeeDetailSnapshot(userId);
		this.ensurePlanCorrectionLoadedForCurrentDrawer();
		this.cdr.markForCheck();
	}

	/** Клик по шапке столбца (руководитель + блок команды): таблица KPI с агрегацией по сотрудникам секции. */
	onSectionColumnHeadClick(col: KpiNewSectionColumn): void {
		if (col.snapshots.length === 0 || !this.canOpenTeamDrawer(col.sectionId)) {
			return;
		}
		this.selectedCompanyKpi = false;
		this.selectedEmployeeUserId = null;
		this.selectedTeamSectionId = col.sectionId;
		this.detailDrawerMode = 'team';
		this.drawerEmployeeUser = null;
		this.drawerEmployeeSectionId = null;
		this.drawerTeamHeadUser = col.headUser;
		this.drawerSectionTitle = col.title.trim();
		const sec = this.drawerSectionTitle.trim();
		this.detailDrawerTitle = sec ? `${sec} · по команде` : 'По команде';
		this.detailDrawerVisible = true;
		this.detailSnapshot = this.aggregatedToDetailSnapshot(
			col.teamAggregated,
			-Math.abs(col.sectionId),
		);
		this.detailLoading = false;
		this.ensurePlanCorrectionLoadedForCurrentDrawer();
		this.cdr.markForCheck();
	}

	/** Блок «Компания»: те же Σ план/факт/прогноз и таблица KPI по сумме всех сотрудников отчёта. */
	onCompanyHeadClick(): void {
		if (this.reportRows.length === 0 || this.companyAggregated == null) {
			return;
		}
		this.selectedCompanyKpi = true;
		this.selectedEmployeeUserId = null;
		this.selectedTeamSectionId = null;
		this.detailDrawerMode = 'company';
		this.drawerEmployeeUser = null;
		this.drawerEmployeeSectionId = null;
		this.drawerTeamHeadUser = null;
		this.drawerSectionTitle = '';
		this.detailDrawerTitle = 'Компания';
		this.detailDrawerVisible = true;
		this.detailSnapshot = this.aggregatedToDetailSnapshot(
			this.companyAggregated,
			-Math.abs(this.companyKpiPseudoSectionId),
		);
		this.detailLoading = false;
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
			this.drawerEmployeeSectionId = null;
			this.drawerTeamHeadUser = null;
			this.drawerSectionTitle = '';
			this.detailLoading = false;
			this.drawerChartsExpanded = false;
			this.drawerSalesChartOptions = null;
			this.resetPlanCorrectionBlock();
		} else if (
			this.detailDrawerMode === 'employee' ||
			this.detailDrawerMode === 'team'
		) {
			this.ensurePlanCorrectionLoadedForCurrentDrawer();
			window.setTimeout(() => {
				if (this.drawerChartsExpanded && this.planCorrectionResult) {
					this.rebuildDrawerSalesChartOptions();
					this.cdr.markForCheck();
				}
			}, 0);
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
			/* Сброс высоты цепочки: иначе в Firefox при печати flex-1 / 100vh дают «пустой» столбец и таблица уезжает на 2-ю страницу. */
			html,
			body {
				height: auto !important;
				min-height: 0 !important;
				max-height: none !important;
			}
			body {
				margin: 0;
				padding: 24px;
				background: #fff;
			}
			.print-drawer {
				display: block !important;
				max-width: 900px;
				margin: 0 auto;
				height: auto !important;
				min-height: 0 !important;
			}
			/* Тело drawer (второй блок): не flex-контейнер на всю высоту окна */
			.print-drawer > div:nth-child(2) {
				display: block !important;
				flex: none !important;
				flex-grow: 0 !important;
				flex-shrink: 0 !important;
				min-height: 0 !important;
				height: auto !important;
				max-height: none !important;
				overflow: visible !important;
			}
			.print-drawer .kpi-new-drawer-table-scroll {
				flex: none !important;
				flex-grow: 0 !important;
				min-height: 0 !important;
				height: auto !important;
				max-height: none !important;
				overflow: visible !important;
			}
			/* Шапка: как в сайдбаре — в отдельном окне нет p-drawer, img с h-full/w-full иначе раздувается на печати. */
			.print-drawer > div:first-child {
				display: flex !important;
				flex-direction: row !important;
				flex-wrap: nowrap !important;
				align-items: center !important;
				gap: 0.75rem !important;
				width: 100% !important;
				flex: none !important;
				box-sizing: border-box !important;
				page-break-after: avoid;
				break-after: avoid-page;
			}
			.print-drawer .h-12.w-12,
			.print-drawer .h-12.w-12.shrink-0 {
				flex-shrink: 0 !important;
				width: 3rem !important;
				height: 3rem !important;
				max-width: 3rem !important;
				max-height: 3rem !important;
				overflow: hidden !important;
				box-sizing: border-box !important;
			}
			.print-drawer .h-12.w-12 img,
			.print-drawer .h-12.w-12.shrink-0 img {
				display: block !important;
				width: 100% !important;
				height: 100% !important;
				max-width: 100% !important;
				max-height: 100% !important;
				object-fit: cover !important;
			}
			.print-drawer .h-12.w-12 img.object-contain,
			.print-drawer .h-12.w-12.shrink-0 img.object-contain {
				object-fit: contain !important;
				padding: 0.25rem !important;
				box-sizing: border-box !important;
			}
			.print-drawer > div:first-child p-button,
			.print-drawer > div:first-child .p-button {
				display: none !important;
			}
			/* Два блока (месяц + год): ряд + зазор; без gap колонки и цифры внутри слипаются в печати. */
			.print-drawer .kpi-drawer-plan-yearly-row:has(> :nth-child(2)) {
				display: flex !important;
				flex-direction: row !important;
				flex-wrap: nowrap !important;
				align-items: flex-start !important;
				gap: 1.25rem !important;
			}
			.print-drawer .kpi-drawer-plan-yearly-row:has(> :nth-child(2)) > div {
				flex: 1 1 0 !important;
				min-width: 0 !important;
			}
			.print-drawer .kpi-drawer-plan-yearly-row:has(> :nth-child(2)) > div:first-child {
				padding-right: 1rem !important;
				margin-right: 0 !important;
				border-right: 1px solid #e2e8f0 !important;
			}
			/* Строки Факт/Прогноз: сетка надёжнее flex при узкой ширине колонки. */
			.print-drawer .kpi-drawer-metric-row {
				display: grid !important;
				grid-template-columns: minmax(4.5rem, auto) minmax(0, 1fr) minmax(3.5rem, auto) !important;
				column-gap: 0.75rem !important;
				row-gap: 0.125rem !important;
				align-items: baseline !important;
				width: 100% !important;
			}
			.p-drawer-header-actions,
			.p-drawer-close-button {
				display: none !important;
			}
			.print-drawer [role='progressbar'] {
				display: none !important;
			}
			.print-drawer .kpi-new-drawer-charts-print-hide {
				display: none !important;
			}
			@media print {
				html,
				body {
					height: auto !important;
					min-height: 0 !important;
					max-height: none !important;
				}
				.print-drawer > div:nth-child(2),
				.print-drawer .kpi-new-drawer-table-scroll {
					height: auto !important;
					max-height: none !important;
					overflow: visible !important;
					flex: none !important;
					flex-grow: 0 !important;
				}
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

	private findCachedSnapshotForUser(userId: number): ManagerSalesPlanSnapshotGql | null {
		const row = this.reportRows.find(r => r.userId === userId);
		return row ?? null;
	}

	private aggregatedToDetailSnapshot(
		agg: ManagerKpiAggregatedReportOutput,
		pseudoUserId: number,
	): ManagerSalesPlanSnapshotGql {
		return {
			__typename: 'ManagerSalesPlanSnapshotOutput',
			userId: pseudoUserId,
			kpiBase: agg.kpiBase,
			kpiMetrics: agg.kpiMetrics,
		} as ManagerSalesPlanSnapshotGql;
	}

	private loadEmployeeDetailSnapshot(userId: number): void {
		const cached = this.findCachedSnapshotForUser(userId);
		if (cached != null) {
			this.detailSnapshot = cached;
			this.detailLoading = false;
			this.cdr.markForCheck();
			return;
		}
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

	/** Публичный URL файла: один `/` между базой `environment.host` и путём (без `//` в стыке). */
	private filePublicUrl(filepath: string): string {
		const base = environment.host.replace(/\/+$/, '');
		const path = filepath.replace(/^\/+/, '');
		return `${base}/${path}`;
	}

	headPhotoUrl(head: UserOutput | null | undefined): string | null {
		const fp = head?.photoFile?.filepath?.trim();
		if (!fp) {
			return null;
		}
		return this.filePublicUrl(fp);
	}

	userPhotoUrl(user: UserOutput | null | undefined): string | null {
		const fp = user?.photoFile?.filepath?.trim();
		if (!fp) {
			return null;
		}
		return this.filePublicUrl(fp);
	}

	/** Первая строка шапки drawer: shortName / отображаемое имя (или «Компания»). */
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
			return this.companyAggregated != null && this.reportRows.length > 0;
		}
		if (this.detailDrawerMode === 'team') {
			return this.selectedTeamSectionId != null;
		}
		return this.selectedEmployeeUserId != null;
	}

	/** План / факт / прогноз для drawer (кэш страницы; компания/команда — из серверных агрегатов). */
	drawerRankTriple(): KpiNewTriple {
		if (this.detailDrawerMode === 'company' && this.companyAggregated != null) {
			return pickKpiTriple(this.companyAggregated.kpiBase, this.rankMetricId);
		}
		if (this.detailDrawerMode === 'team' && this.selectedTeamSectionId != null) {
			const col = this.sectionColumns.find(c => c.sectionId === this.selectedTeamSectionId);
			if (col == null) {
				return { plan: null, fact: null, forecast: null };
			}
			return pickKpiTriple(col.teamAggregated.kpiBase, this.rankMetricId);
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
		if (!kpiForecastDisplayable(t.forecast)) {
			return '—';
		}
		return this.salesFactFormatter.format(t.forecast);
	}

	/**
	 * Сумма месячного плана в ₽ для полосы ранжирования: компания/команда — сумма планов на текущий месяц,
	 * сотрудник — личный план (см. `kpiBase` / агрегаты в отчёте).
	 */
	drawerMonthlyPlanAmountVisible(): boolean {
		const t = this.drawerRankTriple();
		return t.plan != null && Number.isFinite(Number(t.plan)) && Number(t.plan) > 0;
	}

	drawerFormatMonthlyPlanAmount(): string {
		const t = this.drawerRankTriple();
		if (t.plan == null || !Number.isFinite(Number(t.plan)) || Number(t.plan) <= 0) {
			return '—';
		}
		return this.salesFactFormatter.format(t.plan);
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
		if (t.plan == null || t.plan <= 0 || !kpiForecastDisplayable(t.forecast)) {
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
		if (t.plan == null || t.plan <= 0 || !kpiForecastDisplayable(t.forecast)) {
			return KPI_TW.barForecastWarn;
		}
		return (t.forecast / t.plan) * 100 > 100 ? KPI_TW.barForecastGood : KPI_TW.barForecastWarn;
	}

	drawerRankBarAriaLabel(): string {
		const name = this.rankMetricDef().shortBarLabel;
		const t = this.drawerRankTriple();
		const factP =
			t.plan != null && t.plan > 0 && t.fact != null
				? Math.max(0, Math.min(100, Math.round(((t.fact / t.plan) * 100) * 10) / 10))
				: 0;
		if (
			this.rankMetricDef().showForecastInCompanyHeader &&
			t.plan != null &&
			t.plan > 0 &&
			kpiForecastDisplayable(t.forecast)
		) {
			const frc = Math.round(((t.forecast / t.plan) * 100) * 10) / 10;
			return `${name}: факт к плану ${factP}%, прогноз к плану ${frc}%`;
		}
		return `${name}: выполнение плана ${factP}%`;
	}

	/** Заголовок блока ранжирования в drawer: для продаж месяца — явно «месячный». */
	drawerMonthlyRankTitle(): string {
		if (this.rankMetricId === 'salesMonthly') {
			return 'План продаж Месячный';
		}
		return this.rankMetricDef().label;
	}

	/** Годовой план продаж в drawer — только компания и команда (секция). */
	drawerYearlySales(): ManagerKpiYearlySalesPlanOutput | null {
		if (this.detailDrawerMode === 'company') {
			return this.effectiveCompanyYearly();
		}
		if (this.detailDrawerMode === 'team' && this.selectedTeamSectionId != null) {
			const col = this.sectionColumns.find(c => c.sectionId === this.selectedTeamSectionId);
			return col != null ? this.effectiveSectionYearly(col) : null;
		}
		return null;
	}

	drawerYearlyHasPlan(): boolean {
		const y = this.drawerYearlySales();
		if (y == null) {
			return false;
		}
		const p = y.planAmount;
		return p != null && Number.isFinite(Number(p)) && Number(p) > 0;
	}

	drawerYearlyRankVisible(): boolean {
		if (!this.detailDrawerVisible) {
			return false;
		}
		if (this.detailDrawerMode !== 'company' && this.detailDrawerMode !== 'team') {
			return false;
		}
		return this.drawerYearlyHasPlan();
	}

	/** Сумма годового плана в ₽ под заголовком годового блока — компания и команда (`drawerYearlySales`). */
	drawerYearlyPlanSumVisible(): boolean {
		return (
			(this.detailDrawerMode === 'company' || this.detailDrawerMode === 'team') &&
			this.drawerYearlyHasPlan()
		);
	}

	drawerFormatYearlyPlanAmount(): string {
		const t = this.drawerYearlyTriple();
		if (t.plan == null || !Number.isFinite(Number(t.plan)) || Number(t.plan) <= 0) {
			return '—';
		}
		return this.salesFactFormatter.format(t.plan);
	}

	drawerYearlyTriple(): KpiNewTriple {
		const y = this.drawerYearlySales();
		if (y == null || !this.drawerYearlyHasPlan()) {
			return { plan: null, fact: null, forecast: null };
		}
		return {
			plan: y.planAmount ?? null,
			fact: y.factAmount,
			forecast: y.forecastAmount,
		};
	}

	drawerYearlyFormatFactAmount(): string {
		const t = this.drawerYearlyTriple();
		if (t.fact == null) {
			return '—';
		}
		return this.salesFactFormatter.format(t.fact);
	}

	drawerYearlyFormatForecastAmount(): string {
		const t = this.drawerYearlyTriple();
		if (!kpiForecastDisplayable(t.forecast)) {
			return '—';
		}
		return this.salesFactFormatter.format(t.forecast);
	}

	drawerYearlyFactToPlanPercentDisplay(): string {
		const t = this.drawerYearlyTriple();
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return '—';
		}
		return this.formatFactToPlanPercentLabel(t.fact, t.plan);
	}

	drawerYearlyForecastToPlanPercentDisplay(): string {
		const t = this.drawerYearlyTriple();
		if (t.plan == null || t.plan <= 0 || !kpiForecastDisplayable(t.forecast)) {
			return '—';
		}
		return this.formatFactToPlanPercentLabel(t.forecast, t.plan);
	}

	drawerYearlyPlanBarSplit(): KpiNewPlanBarSplit | null {
		if (!this.drawerYearlyHasPlan()) {
			return null;
		}
		const y = this.drawerYearlySales()!;
		const plan = y.planAmount ?? 0;
		return this.buildPlanBarSplit(plan, y.factAmount, y.forecastAmount);
	}

	drawerYearlySimplePlanProgressPercent(): number {
		const t = this.drawerYearlyTriple();
		if (t.plan == null || t.plan <= 0 || t.fact == null) {
			return 0;
		}
		const raw = (t.fact / t.plan) * 100;
		return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
	}

	drawerYearlyForecastSegmentClass(): string {
		const y = this.drawerYearlySales();
		if (y == null || !this.drawerYearlyHasPlan()) {
			return KPI_TW.barForecastWarn;
		}
		const plan = y.planAmount ?? 0;
		const forecast = y.forecastAmount;
		if (plan <= 0 || !kpiForecastDisplayable(forecast)) {
			return KPI_TW.barForecastWarn;
		}
		return (forecast / plan) * 100 > 100 ? KPI_TW.barForecastGood : KPI_TW.barForecastWarn;
	}

	drawerYearlyRankBarAriaLabel(): string {
		const t = this.drawerYearlyTriple();
		const factP =
			t.plan != null && t.plan > 0 && t.fact != null
				? Math.max(0, Math.min(100, Math.round(((t.fact / t.plan) * 100) * 10) / 10))
				: 0;
		const name = this.rankMetricDef().yearlyBarAriaMetricName;
		if (
			this.rankMetricDef().showForecastInCompanyHeader &&
			t.plan != null &&
			t.plan > 0 &&
			kpiForecastDisplayable(t.forecast)
		) {
			const frc = Math.round(((t.forecast / t.plan) * 100) * 10) / 10;
			return `${name}: факт к плану ${factP}%, прогноз к плану ${frc}%`;
		}
		return `${name}: выполнение ${factP}%`;
	}

	private resetPlanCorrectionBlock(): void {
		this.planCorrectionQuerySub?.unsubscribe();
		this.planCorrectionQuerySub = null;
		this.planCorrectionLoading = false;
		this.planCorrectionError = null;
		this.planCorrectionResult = null;
		this.planCorrectionLoadedKey = null;
		this.drawerSalesChartOptions = null;
	}

	/**
	 * Календарный год отчёта — тот же, что у помесячного ряда `managerKpiNewTeamReport.company.monthly`.
	 */
	kpiReportCalendarYear(): number {
		const monthly = this.companyMonthlySales;
		if (monthly.length > 0) {
			const sorted = [...monthly].sort((a, b) => a.month.localeCompare(b.month));
			const y = Number.parseInt(sorted[0].month.slice(0, 4), 10);
			if (Number.isFinite(y) && y >= 2000 && y <= 2100) {
				return y;
			}
		}
		return new Date().getFullYear();
	}

	private planCorrectionRequestKey(): string | null {
		const year = this.kpiReportCalendarYear();
		if (this.detailDrawerMode === 'team') {
			if (this.selectedTeamSectionId == null) {
				return null;
			}
			return `${year}|team|${this.selectedTeamSectionId}`;
		}
		if (this.detailDrawerMode === 'employee') {
			const uid = this.selectedEmployeeUserId;
			const sid =
				this.drawerEmployeeSectionId ??
				this.drawerEmployeeUser?.section?.id ??
				this.drawerEmployeeUser?.sectionId ??
				null;
			if (uid == null || sid == null) {
				return null;
			}
			return `${year}|employee|${uid}|${sid}`;
		}
		return null;
	}

	private buildPlanCorrectionGraphqlInput():
		| {
				year: number;
				mode: KpiPlanCorrectionMode;
				userId?: number;
				sectionId?: number;
		  }
		| null {
		const year = this.kpiReportCalendarYear();
		if (this.detailDrawerMode === 'team') {
			if (this.selectedTeamSectionId == null) {
				return null;
			}
			return {
				year,
				mode: KpiPlanCorrectionMode.Team,
				sectionId: this.selectedTeamSectionId,
			};
		}
		if (this.detailDrawerMode === 'employee') {
			const uid = this.selectedEmployeeUserId;
			const sid =
				this.drawerEmployeeSectionId ??
				this.drawerEmployeeUser?.section?.id ??
				this.drawerEmployeeUser?.sectionId ??
				null;
			if (uid == null || sid == null) {
				return null;
			}
			return {
				year,
				mode: KpiPlanCorrectionMode.Employee,
				userId: uid,
				sectionId: sid,
			};
		}
		return null;
	}

	private fetchPlanCorrectionRecommendations(cacheKey: string): void {
		const input = this.buildPlanCorrectionGraphqlInput();
		if (input == null) {
			this.planCorrectionError =
				'Не удалось запросить рекомендации: у сотрудника нет секции или не выбрана команда.';
			this.cdr.markForCheck();
			return;
		}

		this.planCorrectionQuerySub?.unsubscribe();
		this.planCorrectionLoading = true;
		this.planCorrectionError = null;
		this.planCorrectionResult = null;
		this.drawerSalesChartOptions = null;
		this.cdr.markForCheck();

		this.planCorrectionQuerySub = this.apollo
			.query<{
				managerKpiPlanCorrectionRecommendations: ManagerKpiPlanCorrectionRecommendationsOutput | null;
			}>({
				query: KPI_PLAN_CORRECTION_RECOMMENDATIONS,
				variables: {
					filter: null,
					input,
				},
				fetchPolicy: 'network-only',
			})
			.pipe(
				finalize(() => {
					this.planCorrectionLoading = false;
					this.cdr.markForCheck();
				}),
			)
			.subscribe({
				next: r => {
					const payload = r.data?.managerKpiPlanCorrectionRecommendations ?? null;
					this.planCorrectionResult = payload;
					if (payload != null) {
						this.planCorrectionLoadedKey = cacheKey;
						this.planCorrectionError = null;
						this.rebuildDrawerSalesChartOptions();
					} else {
						this.planCorrectionLoadedKey = null;
						this.planCorrectionError = 'Сервер не вернул данные рекомендаций.';
						this.drawerSalesChartOptions = null;
					}
				},
				error: () => {
					this.planCorrectionResult = null;
					this.planCorrectionLoadedKey = null;
					this.planCorrectionError = 'Не удалось загрузить рекомендации по плану.';
					this.drawerSalesChartOptions = null;
				},
			});
	}

	formatPlanCorrectionMonthLabel(monthKey: string): string {
		const d = new Date(`${monthKey}-01T12:00:00`);
		if (Number.isNaN(d.getTime())) {
			return monthKey.length >= 7 ? monthKey.slice(0, 7) : monthKey;
		}
		return d.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
	}

	private maybeRefreshPlanCorrectionAfterReportUpdate(): void {
		if (
			!this.detailDrawerVisible ||
			(this.detailDrawerMode !== 'employee' && this.detailDrawerMode !== 'team')
		) {
			return;
		}
		const key = this.planCorrectionRequestKey();
		if (key == null) {
			return;
		}
		if (this.planCorrectionLoadedKey !== key) {
			this.fetchPlanCorrectionRecommendations(key);
		}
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

	/** Подпись руководителя на карточке / в drawer: приоритет shortName, иначе ФИО. */
	headLabel(head: UserOutput | null | undefined): string {
		return this.userDisplayName(head);
	}

	headUserInitial(head: UserOutput | null | undefined): string {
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

	/** Заголовок всплывашки: месячный план по метрике ранжирования. */
	kpiMonthlyPopoverTitle(): string {
		if (this.rankMetricId === 'salesMonthly') {
			return 'Месячный план продаж';
		}
		return `Месячный ${this.rankMetricDef().label}`;
	}

	private monthlyKpiPopoverBody(execDisplay: string, forecastDisplay: string): string {
		const title = this.kpiMonthlyPopoverTitle();
		let s = `${title}\nФакт выполнения: ${execDisplay}`;
		if (this.rankMetricDef().showForecastInCompanyHeader) {
			s += `\nПрогноз: ${forecastDisplay}`;
		}
		return s;
	}

	/** Всплывашка на блок месячных цифр + полос на карточке компании. */
	companyMonthlyCardBlockTooltip(): string {
		const { planSum, factSum, forecastSum } = this.companyTripleSums(this.rankMetricId);
		const exec =
			planSum <= 0 ? '—' : this.formatFactToPlanPercentLabel(factSum, planSum);
		const fc =
			planSum <= 0 || !kpiForecastDisplayable(forecastSum)
				? '—'
				: this.formatFactToPlanPercentLabel(forecastSum, planSum);
		return this.monthlyKpiPopoverBody(exec, fc);
	}

	/** Всплывашка на блок месячных цифр + полос в шапке секции. */
	sectionMonthlyCardBlockTooltip(col: KpiNewSectionColumn): string {
		const { planSum, factSum, forecastSum } = this.sectionTripleSums(col, this.rankMetricId);
		const exec =
			planSum <= 0 ? '—' : this.formatFactToPlanPercentLabel(factSum, planSum);
		const fc =
			planSum <= 0 || !kpiForecastDisplayable(forecastSum)
				? '—'
				: this.formatFactToPlanPercentLabel(forecastSum, planSum);
		return this.monthlyKpiPopoverBody(exec, fc);
	}

	/** Всплывашка на блок месячных цифр + полос на карточке сотрудника. */
	memberMonthlyCardBlockTooltip(userId: number): string {
		const t = this.getTriple(userId, this.rankMetricId);
		const exec =
			t.plan == null || t.plan <= 0 || t.fact == null
				? '—'
				: this.formatFactToPlanPercentLabel(t.fact, t.plan);
		const fc =
			t.plan == null || t.plan <= 0 || !kpiForecastDisplayable(t.forecast)
				? '—'
				: this.formatFactToPlanPercentLabel(t.forecast, t.plan);
		return this.monthlyKpiPopoverBody(exec, fc);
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
		if (t.plan == null || t.plan <= 0 || !kpiForecastDisplayable(t.forecast)) {
			return 0;
		}
		const raw = (t.forecast / t.plan) * 100;
		return Math.round(raw * 10) / 10;
	}

	forecastSegmentClassForUser(userId: number, metricId: KpiNewMetricId): string {
		const t = this.getTriple(userId, metricId);
		if (t.plan == null || t.plan <= 0 || !kpiForecastDisplayable(t.forecast)) {
			return KPI_TW.barForecastWarn;
		}
		return (t.forecast / t.plan) * 100 > 100 ? KPI_TW.barForecastGood : KPI_TW.barForecastWarn;
	}

	sectionTeamForecastSegmentClass(col: KpiNewSectionColumn, metricId: KpiNewMetricId): string {
		const { planSum, forecastSum } = this.sectionTripleSums(col, metricId);
		if (planSum <= 0 || !kpiForecastDisplayable(forecastSum)) {
			return KPI_TW.barForecastWarn;
		}
		return (forecastSum / planSum) * 100 > 100 ? KPI_TW.barForecastGood : KPI_TW.barForecastWarn;
	}

	/** Классы цвета текста прогноза в шапке секции — как {@link sectionTeamForecastSegmentClass}. */
	sectionHeadForecastTextClass(col: KpiNewSectionColumn): Record<string, boolean> {
		const show = this.sectionForecastToPlanRawPercent(col) != null;
		const good =
			show &&
			this.sectionTeamForecastSegmentClass(col, this.rankMetricId) === KPI_TW.barForecastGood;
		return {
			'kpi-new-text-green': good,
			'kpi-new-text-warn': show && !good,
		};
	}

	/** Доп. классы хоста карточки «Компания» (без цветного фона по прогнозу). */
	companyCardSurfaceExtraClasses(): string[] {
		return [];
	}

	/** Доп. классы хоста шапки секции (без цветного фона по прогнозу). */
	sectionCardSurfaceExtraClasses(_col: KpiNewSectionColumn): string[] {
		return [];
	}

	/** Классы для [ngClass] карточки «Компания» (в шаблоне нельзя использовать spread). */
	companyCardHostNgClass(): string[] {
		return [...this.companyCardSurfaceExtraClasses(), 'hover:shadow-none'];
	}

	/** Классы для [ngClass] шапки секции. */
	sectionCardHostNgClass(col: KpiNewSectionColumn): string[] {
		return [...this.sectionCardSurfaceExtraClasses(col), 'hover:shadow-none'];
	}

	/** Доп. классы строки сотрудника (без цветного фона по прогнозу). */
	memberCardSurfaceExtraClasses(_userId: number): string[] {
		return [];
	}

	/** [ngClass] для `<li>` сотрудника: при скрытых полосах — разделитель снизу (кроме последней строки). */
	memberCardLiNgClass(userId: number): string[] {
		const base = this.memberCardSurfaceExtraClasses(userId);
		if (!this.hideMemberProgressBars) {
			return base;
		}
		return [...base, 'border-b', 'border-slate-200', 'last:border-b-0'];
	}

	/** Прозрачность красной заливки карточки: прогноз 0% → 30%, ~100% → 10% (линейно по [0, 99.99]). */
	private static readonly KPI_CARD_WARN_ALPHA_AT_ZERO = 0.3;
	private static readonly KPI_CARD_WARN_ALPHA_AT_FULL = 0.05;
	private static readonly KPI_CARD_WARN_ALPHA_REF_PCT = 99.99;

	/** То же для шапки колонки секции. */
	sectionHeadCardWarnSurfaceBackground(col: KpiNewSectionColumn): string | null {
		if (!this.sectionHeadPhotoForecastAccentActive(col)) {
			return null;
		}
		return this.kpiCardWarnSurfaceBackgroundFromForecastPct(this.sectionForecastToPlanRawPercent(col));
	}

	/** То же для строки сотрудника. */
	memberCardWarnSurfaceBackground(userId: number): string | null {
		if (!this.memberPhotoForecastAccentActive(userId)) {
			return null;
		}
		return this.kpiCardWarnSurfaceBackgroundFromForecastPct(
			this.memberForecastToPlanRawPercent(userId),
		);
	}

	private kpiCardWarnSurfaceBackgroundFromForecastPct(pct: number | null): string {
		const a0 = KpiNewPageComponent.KPI_CARD_WARN_ALPHA_AT_ZERO;
		const a1 = KpiNewPageComponent.KPI_CARD_WARN_ALPHA_AT_FULL;
		const ref = KpiNewPageComponent.KPI_CARD_WARN_ALPHA_REF_PCT;
		if (pct == null || !Number.isFinite(pct)) {
			return `rgba(255, 0, 0, ${a0})`;
		}
		const p = Math.max(0, Math.min(ref, pct));
		const alpha = a0 + (p / ref) * (a1 - a0);
		const a = Math.round(alpha * 10000) / 10000;
		return `rgba(255, 0, 0, ${a})`;
	}

	/**
	 * Кружок логотипа/фото: рамка и фон в акценте при прогнозе ≤100% к плану по метрике ранжирования
	 * (месячный план/прогноз, тот же {@link rankMetricId}, что и полоса/ранжирование).
	 */
	companyHeadPhotoForecastAccentActive(): boolean {
		if (!this.rankMetricDef().showForecastInCompanyHeader) {
			return false;
		}
		if (!this.companyHasPlanForPercentRow()) {
			return false;
		}
		return this.companyForecastSegmentClass(this.rankMetricId) !== KPI_TW.barForecastGood;
	}

	/** @see {@link companyHeadPhotoForecastAccentActive} — шапка столбца секции. */
	sectionHeadPhotoForecastAccentActive(col: KpiNewSectionColumn): boolean {
		if (!this.rankMetricDef().showForecastInCompanyHeader) {
			return false;
		}
		if (!this.sectionHasPlanForPercentRow(col)) {
			return false;
		}
		return (
			this.sectionTeamForecastSegmentClass(col, this.rankMetricId) !== KPI_TW.barForecastGood
		);
	}

	/** @see {@link companyHeadPhotoForecastAccentActive} — аватар в списке сотрудников. */
	memberPhotoForecastAccentActive(userId: number): boolean {
		if (!this.rankMetricDef().showForecastInCompanyHeader) {
			return false;
		}
		if (!this.memberHasPlanForPercentRow(userId)) {
			return false;
		}
		return (
			this.forecastSegmentClassForUser(userId, this.rankMetricId) !== KPI_TW.barForecastGood
		);
	}

	/** Шапка drawer: тот же признак, что и у соответствующей карточки. */
	drawerHeadPhotoForecastAccentActive(): boolean {
		if (!this.detailDrawerVisible) {
			return false;
		}
		if (this.detailDrawerMode === 'company') {
			return this.companyHeadPhotoForecastAccentActive();
		}
		if (this.detailDrawerMode === 'team' && this.selectedTeamSectionId != null) {
			const col = this.sectionColumns.find(c => c.sectionId === this.selectedTeamSectionId);
			return col != null && this.sectionHeadPhotoForecastAccentActive(col);
		}
		if (this.detailDrawerMode === 'employee' && this.selectedEmployeeUserId != null) {
			return this.memberPhotoForecastAccentActive(this.selectedEmployeeUserId);
		}
		return false;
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
		const t = this.getTriple(userId, metricId);
		if (
			KPI_NEW_METRIC_BY_ID[metricId].showForecastInCompanyHeader &&
			t.plan != null &&
			t.plan > 0 &&
			kpiForecastDisplayable(t.forecast)
		) {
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
		if (
			KPI_NEW_METRIC_BY_ID[metricId].showForecastInCompanyHeader &&
			kpiForecastDisplayable(sums.forecastSum)
		) {
			return `Команда (${name}): факт к плану ${factP}%, прогноз ${frc}%`;
		}
		return `Команда (${name}): выполнение ${factP}%`;
	}

	/** Годовой план секции по выбранной метрике: есть числовой план > 0. */
	sectionYearlyHasPlan(col: KpiNewSectionColumn): boolean {
		const y = this.effectiveSectionYearly(col);
		const p = y.planAmount;
		return p != null && Number.isFinite(Number(p)) && Number(p) > 0;
	}

	/** % факт/годовой план (как {@link sectionFactToPlanRawPercent} для месяца). */
	sectionYearlyFactToPlanRawPercent(col: KpiNewSectionColumn): number | null {
		if (!this.sectionYearlyHasPlan(col)) {
			return null;
		}
		const y = this.effectiveSectionYearly(col);
		const plan = y.planAmount ?? 0;
		const fact = y.factAmount;
		return (fact / plan) * 100;
	}

	/** % прогноз/годовой план. */
	sectionYearlyForecastToPlanRawPercent(col: KpiNewSectionColumn): number | null {
		if (!this.sectionYearlyHasPlan(col)) {
			return null;
		}
		if (!this.rankMetricDef().showForecastInCompanyHeader) {
			return null;
		}
		const y = this.effectiveSectionYearly(col);
		const plan = y.planAmount ?? 0;
		const forecast = y.forecastAmount;
		if (plan <= 0 || !kpiForecastDisplayable(forecast)) {
			return null;
		}
		return (forecast / plan) * 100;
	}

	/** Всплывашка на блок годовых цифр + полосы в шапке секции. */
	sectionYearlyCardBlockTooltip(col: KpiNewSectionColumn): string {
		const y = this.effectiveSectionYearly(col);
		const plan = y.planAmount ?? 0;
		const fact = y.factAmount;
		const forecast = y.forecastAmount;
		const exec =
			plan <= 0 ? '—' : this.formatFactToPlanPercentLabel(fact, plan);
		const fc =
			plan <= 0 || !kpiForecastDisplayable(forecast)
				? '—'
				: this.formatFactToPlanPercentLabel(forecast, plan);
		let s = `${this.rankMetricDef().yearlyPopoverTitle}\nФакт выполнения: ${exec}`;
		if (this.rankMetricDef().showForecastInCompanyHeader) {
			s += `\nПрогноз: ${fc}`;
		}
		return s;
	}

	/** Цвет подписи прогноза над годовой полосой. */
	sectionYearlyHeadForecastTextClass(col: KpiNewSectionColumn): Record<string, boolean> {
		const show = this.sectionYearlyForecastToPlanRawPercent(col) != null;
		const good =
			show && this.sectionYearlyForecastSegmentClass(col) === KPI_TW.barForecastGood;
		return {
			'kpi-new-text-green': good,
			'kpi-new-text-warn': show && !good,
		};
	}

	/** Как месячный split-прогноз, но по эффективному годовому блоку (факт/прогноз к плану). */
	sectionYearlyPlanBarSplit(col: KpiNewSectionColumn): KpiNewPlanBarSplit | null {
		if (!this.sectionYearlyHasPlan(col)) {
			return null;
		}
		const y = this.effectiveSectionYearly(col);
		const plan = y.planAmount ?? 0;
		return this.buildPlanBarSplit(plan, y.factAmount, y.forecastAmount);
	}

	sectionYearlyProgressPercent(col: KpiNewSectionColumn): number {
		if (!this.sectionYearlyHasPlan(col)) {
			return 0;
		}
		const y = this.effectiveSectionYearly(col);
		const plan = y.planAmount ?? 0;
		const fact = y.factAmount;
		const raw = (fact / plan) * 100;
		return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
	}

	sectionYearlyForecastSegmentClass(col: KpiNewSectionColumn): string {
		if (!this.sectionYearlyHasPlan(col)) {
			return KPI_TW.barForecastWarn;
		}
		const y = this.effectiveSectionYearly(col);
		const plan = y.planAmount ?? 0;
		const forecast = y.forecastAmount;
		if (plan <= 0 || !kpiForecastDisplayable(forecast)) {
			return KPI_TW.barForecastWarn;
		}
		return (forecast / plan) * 100 > 100 ? KPI_TW.barForecastGood : KPI_TW.barForecastWarn;
	}

	sectionYearlyBarAriaLabel(col: KpiNewSectionColumn): string {
		const name = this.rankMetricDef().yearlyBarAriaMetricName;
		const y = this.effectiveSectionYearly(col);
		const plan = y.planAmount ?? 0;
		const forecast = y.forecastAmount;
		const factP = this.sectionYearlyProgressPercent(col);
		if (
			this.rankMetricDef().showForecastInCompanyHeader &&
			plan > 0 &&
			kpiForecastDisplayable(forecast)
		) {
			const frc = Math.round(((forecast / plan) * 100) * 10) / 10;
			return `${name}: факт к плану ${factP}%, прогноз к плану ${frc}%`;
		}
		return `${name}: выполнение ${factP}%`;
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
		if (planSum <= 0 || !kpiForecastDisplayable(forecastSum)) {
			return KPI_TW.barForecastWarn;
		}
		return (forecastSum / planSum) * 100 > 100 ? KPI_TW.barForecastGood : KPI_TW.barForecastWarn;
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
		if (
			KPI_NEW_METRIC_BY_ID[metricId].showForecastInCompanyHeader &&
			kpiForecastDisplayable(sums.forecastSum)
		) {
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
		if (
			!this.rankMetricDef().showForecastInCompanyHeader ||
			sums.planSum <= 0 ||
			!kpiForecastDisplayable(sums.forecastSum)
		) {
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
