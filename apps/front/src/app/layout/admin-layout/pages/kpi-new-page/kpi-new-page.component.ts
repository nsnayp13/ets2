import { ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { catchError, map } from 'rxjs/operators';
import { of } from 'rxjs';
import { DrawerModule } from 'primeng/drawer';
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
		SelectModule,
		CheckboxModule,
		TooltipModule,
		KpiMetricsTableComponent,
	],
	templateUrl: './kpi-new-page.component.html',
	styleUrl: './kpi-new-page.component.css',
})
export class KpiNewPageComponent implements OnInit, OnDestroy {
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);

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

	ngOnInit(): void {
		this.apollo
			.query<{ managerSalesPlanSnapshots: KpiNewPageSnapshot[] }>({
				query: KPI_NEW_PAGE_DATA,
				variables: { filter: null },
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(r =>
					(r.data?.managerSalesPlanSnapshots ?? []).filter(
						snapshotHasPositiveMonthlySalesPlan,
					),
				),
				catchError(() => {
					this.error = 'Не удалось загрузить managerSalesPlanSnapshots.';
					this.loading = false;
					return of(null);
				}),
			)
			.subscribe({
				next: report => {
					if (report === null) {
						this.cdr.markForCheck();
						return;
					}
					this.applyPageData(report);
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

	private applyPageData(report: KpiNewPageSnapshot[]): void {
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
	}

	private applyRankingOnly(): void {
		if (this.reportRows.length === 0) {
			this.sectionColumns = [];
			this.clearKpiTileCache();
			this.cdr.markForCheck();
			return;
		}
		const columnsAll = this.buildSectionColumns(this.reportRows).map(col => ({
			...col,
			snapshots: this.sortSnapshotsByRankMetric(col.snapshots),
		}));
		this.sectionColumns = this.sortSectionColumnsByRankMetric(columnsAll);
		this.rebuildKpiTileCache();
		this.cdr.markForCheck();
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
		this.applyRankingOnly();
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
