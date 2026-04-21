import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Apollo } from 'apollo-angular';
import type { EChartsOption } from 'echarts';
import { NgxEchartsModule } from 'ngx-echarts';
import { map, timer } from 'rxjs';

import {
	type CallOutput,
	type ClientOutput,
	KpiPlanCorrectionMode,
	type ManagerKpiMetricValuesOutput,
	type ManagerKpiPlanCorrectionRecommendationsOutput,
	type ManagerSalesPlanSnapshotOutput,
	type SaleSummary,
	type UserOutput,
} from '@common/back-gql/graphql';

import { KpiAnimatedMetricValueComponent } from '../../../admin-layout/pages/kpi-new-page/kpi-animated-metric-value.component';
import { KPI_PLAN_CORRECTION_RECOMMENDATIONS } from '../../../admin-layout/pages/kpi-new-page/kpi-new-page.query';
import { environment } from '../../../../../environments/environment';
import {
	buildManagerDashboardMonthlySalesEChartsOption,
	planCorrectionChartAriaLabel,
} from './manager-dashboard-monthly-sales-chart.util';
import { ManagerDashboardPageDataService } from './manager-dashboard-page-data.service';
import type { ManagerDashboardPageLoadState } from './manager-dashboard-page-data.service';
import {
	getLocalCalendarDayBoundsIso,
	MANAGER_DASHBOARD_ORDERS_TODAY,
} from './manager-dashboard-page.query';

const RUB0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

function filePublicUrl(filepath: string): string {
	const base = environment.host.replace(/\/+$/, '');
	const path = filepath.replace(/^\/+/, '');
	return `${base}/${path}`;
}

function userPhotoUrl(user: UserOutput | null | undefined): string | null {
	const fp = user?.photoFile?.filepath?.trim();
	if (!fp) {
		return null;
	}
	return filePublicUrl(fp);
}

function userDisplayName(user: UserOutput | null | undefined): string {
	if (!user) {
		return '';
	}
	const fn = user.fullName?.trim();
	if (fn) {
		return fn;
	}
	const parts = [user.lastName, user.name, user.secondName].map(s => s?.trim()).filter(Boolean);
	return parts.join(' ');
}

function userInitial(user: UserOutput | null | undefined): string {
	const ln = user?.lastName?.trim();
	if (ln?.length) {
		return ln[0]!.toUpperCase();
	}
	const n = user?.name?.trim();
	if (n?.length) {
		return n[0]!.toUpperCase();
	}
	return '?';
}

function formatDurationSec(sec: number | null | undefined): string {
	if (sec == null || !Number.isFinite(sec) || sec < 0) {
		return '—';
	}
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	return `${m}:${s.toString().padStart(2, '0')}`;
}

function clampPct(n: number): number {
	if (!Number.isFinite(n)) {
		return 0;
	}
	return Math.min(100, Math.max(0, n));
}

/** Окно «клиент сейчас на портале» по последнему hit (синхрон с poll/refetch). */
const LAST_HIT_ONLINE_MS = 15 * 60 * 1000;

/** Как в `KpiNewPageComponent.kpiCardWarnSurfaceBackgroundFromForecastPct` — те же альфы и ref. */
const KPI_CARD_WARN_ALPHA_AT_ZERO = 0.3;
const KPI_CARD_WARN_ALPHA_AT_FULL = 0.05;
const KPI_CARD_WARN_ALPHA_REF_PCT = 99.99;

const PIPELINE_BUCKET_LABELS = [
	'В этом месяце',
	'1 мес. без покупок',
	'2 мес. без покупок',
	'3 мес. без покупок',
	'4 мес. без покупок',
	'5 мес. без покупок',
	'6+ мес. без покупок',
] as const;

function purchasePipelineBucketIndex(monthsWithoutPurchase: number | null | undefined): number {
	if (monthsWithoutPurchase == null || !Number.isFinite(Number(monthsWithoutPurchase))) {
		return 6;
	}
	const n = Math.max(0, Math.floor(Number(monthsWithoutPurchase)));
	return Math.min(6, n);
}

function callLastDateSortKey(iso: string | null | undefined): number {
	if (!iso) {
		return Number.NEGATIVE_INFINITY;
	}
	const t = new Date(iso).getTime();
	return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t;
}

function compareClientsByCallLastDateOldestFirst(a: ClientOutput, b: ClientOutput): number {
	const ka = callLastDateSortKey(a.callLastDate);
	const kb = callLastDateSortKey(b.callLastDate);
	if (ka !== kb) {
		return ka - kb;
	}
	return (a.id ?? 0) - (b.id ?? 0);
}

/** Месяцев с отгрузками за последние 12 мес. (`purchaseFrequency` на бэке), null → 0. */
function normPurchaseFreqMonths(v: number | null | undefined): number {
	if (v == null || !Number.isFinite(Number(v))) {
		return 0;
	}
	return Math.max(0, Math.min(12, Math.floor(Number(v))));
}

/** Месяцев без отгрузок в скользящем окне (`monthsWithoutPurchase`), null → 0 для тона. */
function normMonthsWithoutPurchase(v: number | null | undefined): number {
	if (v == null || !Number.isFinite(Number(v))) {
		return 0;
	}
	return Math.max(0, Math.min(7, Math.floor(Number(v))));
}

/**
 * Месяцев в базе с регистрации, **не более 12** (бэк: `monthsSinceCreation`).
 * Если поля нет — 12, как окно подсчёта `purchaseFrequency` (скользящие 12 к. мес.).
 */
function driftCompareWindowMonths(monthsSinceCreation: number | null | undefined): number {
	if (monthsSinceCreation == null || !Number.isFinite(Number(monthsSinceCreation))) {
		return 12;
	}
	return Math.min(12, Math.max(1, Math.floor(Number(monthsSinceCreation))));
}

/**
 * «Плохость» отклонения 0..KPI_CARD_WARN_ALPHA_REF_PCT для той же шкалы альфы, что KPI New.
 * 6 ступеней по паузе: `band = min(5, g)`; плюс доля избытка `(g*f - D) / (6*f)` — «6» как масштаб колонок.
 * Подсветка только при `g*f > D` (строго хуже нормы) или при `g >= 6` / (`f < 3` и `g >= 5`).
 */
function pipelineClientDeviationSeverity(
	purchaseFrequency: number | null | undefined,
	monthsWithoutPurchase: number | null | undefined,
	monthsSinceCreation: number | null | undefined,
): number {
	const ref = KPI_CARD_WARN_ALPHA_REF_PCT;
	const f = normPurchaseFreqMonths(purchaseFrequency);
	const g = normMonthsWithoutPurchase(monthsWithoutPurchase);
	const D = driftCompareWindowMonths(monthsSinceCreation);

	if (g >= 6) {
		return ref;
	}

	if (f >= 3) {
		if (g * f <= D) {
			return 0;
		}
		const band = Math.min(5, g);
		const bandSeverity = (band / 5) * ref;
		const excess = g * f - D;
		const excessSeverity = Math.min(ref, (excess / Math.max(1, 6 * Math.max(f, 1))) * ref);
		return Math.min(ref, bandSeverity * 0.45 + excessSeverity * 0.55);
	}

	if (g >= 5) {
		return ref;
	}

	return 0;
}

/** Как `kpiCardWarnSurfaceBackgroundFromForecastPct` в KPI New: выше `p` — светлее красный. */
function kpiWarnRgbaFromGoodnessP(p: number | null): string {
	const a0 = KPI_CARD_WARN_ALPHA_AT_ZERO;
	const a1 = KPI_CARD_WARN_ALPHA_AT_FULL;
	const ref = KPI_CARD_WARN_ALPHA_REF_PCT;
	if (p == null || !Number.isFinite(p)) {
		return `rgba(255, 0, 0, ${a0})`;
	}
	const pClamped = Math.max(0, Math.min(ref, p));
	const alpha = a0 + (pClamped / ref) * (a1 - a0);
	const a = Math.round(alpha * 10000) / 10000;
	return `rgba(255, 0, 0, ${a})`;
}

/** Сортировка внутри колонки канбана: сначала сила отклонения, затем пауза, активность за год, звонок. */
function compareClientsInPurchasePipelineColumn(a: ClientOutput, b: ClientOutput): number {
	const sB = pipelineClientDeviationSeverity(
		b.purchaseFrequency,
		b.monthsWithoutPurchase,
		b.monthsSinceCreation,
	);
	const sA = pipelineClientDeviationSeverity(
		a.purchaseFrequency,
		a.monthsWithoutPurchase,
		a.monthsSinceCreation,
	);
	if (sB !== sA) {
		return sB - sA;
	}

	const gapB = normMonthsWithoutPurchase(b.monthsWithoutPurchase);
	const gapA = normMonthsWithoutPurchase(a.monthsWithoutPurchase);
	if (gapB !== gapA) {
		return gapB - gapA;
	}

	const freqB = normPurchaseFreqMonths(b.purchaseFrequency);
	const freqA = normPurchaseFreqMonths(a.purchaseFrequency);
	if (freqB !== freqA) {
		return freqB - freqA;
	}

	return compareClientsByCallLastDateOldestFirst(a, b);
}

function lastActiveSortKey(c: ClientOutput): number {
	return c.lastActive ? new Date(c.lastActive).getTime() : Number.NEGATIVE_INFINITY;
}

/**
 * Дашборд рабочего дня менеджера: `/layout/admin/manager/dashboard/:userId`.
 *
 * IA: шапка → «сегодня» / «месяц» → портфель (портал) → операционка → KPI базы/ABC → YTD →
 * канбан клиентов по `monthsWithoutPurchase` (паттерн покупок / звонок в карточке).
 */
@Component({
	selector: 'ets-manager-dashboard-page',
	standalone: true,
	imports: [CommonModule, NgxEchartsModule, KpiAnimatedMetricValueComponent],
	providers: [ManagerDashboardPageDataService],
	templateUrl: './manager-dashboard-page.component.html',
	styleUrl: './manager-dashboard-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardPageComponent {
	private readonly route = inject(ActivatedRoute);
	private readonly dashboardData = inject(ManagerDashboardPageDataService);
	private readonly apollo = inject(Apollo);
	private planCorrectionRequestId = 0;
	private ordersTodayRequestId = 0;

	/** Заказы клиентов портфеля за сегодня — загружаются отдельным эффектом после clients. */
	readonly ordersTodayState = signal<{
		loading: boolean;
		error: string | null;
		data: Array<{ id: number; dateCreate?: string | null; sum?: number | null; comment?: string | null; clientCompanyName?: string | null; itemsCount: number }> | null;
	}>({ loading: false, error: null, data: null });

	/** Данные графика «план / факт по месяцам» — тот же источник, что drawer KPI New у сотрудника. */
	readonly planCorrectionState = signal<{
		loading: boolean;
		error: string | null;
		data: ManagerKpiPlanCorrectionRecommendationsOutput | null;
	}>({ loading: false, error: null, data: null });

	readonly userId = toSignal(
		this.route.paramMap.pipe(map(pm => pm.get('userId') ?? '')),
		{ initialValue: this.route.snapshot.paramMap.get('userId') ?? '' },
	);

	private readonly userIdNum$ = this.route.paramMap.pipe(
		map(pm => {
			const raw = pm.get('userId') ?? '';
			const n = parseInt(raw, 10);
			return Number.isFinite(n) && n > 0 ? n : null;
		}),
	);

	readonly dashboard = toSignal(this.dashboardData.watchByUserId(this.userIdNum$), {
		initialValue: {
			loading: true,
			error: null,
			data: null,
		} satisfies ManagerDashboardPageLoadState,
	});

	/** Раз в минуту пересчитываем бейджи «активен» без ожидания сети (poll запроса тоже 60 с). */
	private readonly minuteTick = toSignal(timer(0, 60_000), { initialValue: 0 });

	readonly snapshotFirst = computed(() => this.dashboard().data?.managerSalesPlanSnapshots?.[0] ?? null);

	/** Сотрудник для шапки и секции маскирования: снимок → `user`. */
	readonly displayUser = computed((): UserOutput | null => {
		const snap = this.snapshotFirst();
		const u = this.dashboard().data?.user;
		return snap?.manager ?? u ?? null;
	});

	readonly employeeSectionId = computed((): number | null => {
		const id = this.displayUser()?.section?.id ?? this.displayUser()?.sectionId;
		if (id == null || !Number.isFinite(Number(id))) {
			return null;
		}
		return Number(id);
	});

	readonly canShowAbsoluteSums = computed((): boolean => {
		const sid = this.employeeSectionId();
		if (sid == null) {
			return false;
		}
		const allowed = this.dashboard().data?.managerKpiAllowedSectionIds ?? [];
		return new Set(allowed).has(sid);
	});

	readonly callsSorted = computed((): CallOutput[] => {
		const list = this.dashboard().data?.calls ?? [];
		return [...list].sort((a, b) => {
			const ta = a.dateCreate ? new Date(a.dateCreate).getTime() : 0;
			const tb = b.dateCreate ? new Date(b.dateCreate).getTime() : 0;
			return tb - ta;
		});
	});

	/** Суммарная и средняя длительность звонков за сегодня (сек). */
	readonly callsTodayDurationStats = computed(() => {
		const calls = this.callsSorted();
		let total = 0;
		for (const c of calls) {
			total += Number(c.duration) || 0;
		}
		const n = calls.length;
		return { n, total, avg: n > 0 ? Math.round(total / n) : 0 };
	});

	/** Прогресс «звонки база»: факт к плану за месяц (для мини-полосы). */
	readonly callsBaseMonthBarPct = computed((): number | null => {
		const kb = this.snapshotFirst()?.kpiBase;
		const plan = kb?.callsCurrentBasePlanCount;
		const fact = kb?.callsCurrentBaseFactCount;
		if (plan == null || fact == null) {
			return null;
		}
		const p = Number(plan);
		if (!Number.isFinite(p) || p <= 0) {
			return null;
		}
		const f = Number(fact);
		if (!Number.isFinite(f)) {
			return null;
		}
		return clampPct((f / p) * 100);
	});

	/** Прогресс встреч ABC: факт к плану за месяц. */
	readonly meetingsAbcMonthBarPct = computed((): number | null => {
		const kb = this.snapshotFirst()?.kpiBase;
		const plan = kb?.meetingsCurrentMonthAbcPlanCount;
		const fact = kb?.meetingsCurrentMonthAbcFactCount;
		if (plan == null || fact == null) {
			return null;
		}
		const p = Number(plan);
		if (!Number.isFinite(p) || p <= 0) {
			return null;
		}
		const f = Number(fact);
		if (!Number.isFinite(f)) {
			return null;
		}
		return clampPct((f / p) * 100);
	});

	/** Все клиенты ответственного, свежие сверху по `lastActive`, без активности — в конце. */
	readonly clientsPortfolioSorted = computed((): ClientOutput[] => {
		const list = [...(this.dashboard().data?.clients ?? [])];
		return list.sort((a, b) => {
			const diff = lastActiveSortKey(b) - lastActiveSortKey(a);
			if (diff !== 0) {
				return diff;
			}
			return (b.id ?? 0) - (a.id ?? 0);
		});
	});

	/**
	 * Снимок списка для шаблона (без `signal()` в `@for` / `@if` — избегаем редких сбоев HMR/компиляции).
	 * Всегда массив: при горячей подмене класса сигнал может кратковременно отсутствовать.
	 */
	get portfolioClients(): ClientOutput[] {
		const sig = this.clientsPortfolioSorted;
		const raw = typeof sig === 'function' ? sig() : [];
		return Array.isArray(raw) ? raw : [];
	}

	/**
	 * Канбан по `monthsWithoutPurchase`: 7 колонок; внутри — по отклонению от паттерна покупок
	 * (`purchaseFrequency` × пауза), затем по дате звонка.
	 */
	readonly clientsPurchasePipelineColumns = computed(() => {
		const list = [...(this.dashboard().data?.clients ?? [])];
		const buckets: ClientOutput[][] = Array.from({ length: 7 }, () => []);
		for (const c of list) {
			buckets[purchasePipelineBucketIndex(c.monthsWithoutPurchase)]!.push(c);
		}
		for (const col of buckets) {
			col.sort(compareClientsInPurchasePipelineColumn);
		}
		return PIPELINE_BUCKET_LABELS.map((label, i) => ({
			label,
			clients: buckets[i] ?? [],
		}));
	});

	get purchasePipelineColumns(): { label: string; clients: ClientOutput[] }[] {
		const sig = this.clientsPurchasePipelineColumns;
		const raw = typeof sig === 'function' ? sig() : [];
		return Array.isArray(raw) ? raw : [];
	}

	/** Итого по заказам за сегодня: сумма и количество. */
	readonly ordersTodayTotals = computed(() => {
		const list = this.ordersTodayState().data ?? [];
		const sumTotal = list.reduce((acc, o) => acc + (Number(o.sum) || 0), 0);
		return { count: list.length, sumTotal };
	});

	/** Сумма и число документов за сегодня по клиенту (из `realizations`). */
	readonly salesTodayByClient = computed(() => {
		const rows = this.dashboard().data?.realizations ?? [];
		const acc = new Map<number, { name: string; sum: number; docCount: number }>();
		for (const r of rows) {
			const cid = r.client?.id;
			if (cid == null) {
				continue;
			}
			const name = r.client?.company?.name?.trim() || `Клиент #${cid}`;
			const cur = acc.get(cid);
			const add = Number(r.debit) || 0;
			acc.set(cid, {
				name,
				sum: (cur?.sum ?? 0) + add,
				docCount: (cur?.docCount ?? 0) + 1,
			});
		}
		return [...acc.entries()]
			.map(([clientId, v]) => ({ clientId, ...v }))
			.sort((a, b) => b.sum - a.sum);
	});

	get salesTodayRows(): { clientId: number; name: string; sum: number; docCount: number }[] {
		const sig = this.salesTodayByClient;
		const raw = typeof sig === 'function' ? sig() : [];
		return Array.isArray(raw) ? raw : [];
	}

	/** Итого по всем строкам реализаций за сегодня (в т.ч. без привязки к клиенту в таблице). */
	readonly salesTodayRealizationTotals = computed(() => {
		const rows = this.dashboard().data?.realizations ?? [];
		let sumTotal = 0;
		for (const r of rows) {
			sumTotal += Number(r.debit) || 0;
		}
		return { docTotal: rows.length, sumTotal };
	});

	get salesTodayTotals(): { docTotal: number; sumTotal: number } {
		const sig = this.salesTodayRealizationTotals;
		const raw = typeof sig === 'function' ? sig() : { docTotal: 0, sumTotal: 0 };
		return raw && typeof raw === 'object' ? raw : { docTotal: 0, sumTotal: 0 };
	}

	readonly salesMonthlyMetric = computed((): ManagerKpiMetricValuesOutput | null => {
		return this.snapshotFirst()?.kpiMetrics?.salesMonthly ?? null;
	});

	readonly monthlyFactToPlanPct = computed((): number | null => {
		const m = this.salesMonthlyMetric();
		const plan = m?.planAmount ?? this.snapshotFirst()?.kpiBase?.salesMonthlyPlanAmount;
		const fact = m?.factAmount ?? this.snapshotFirst()?.kpiBase?.salesMonthlyFactAmount;
		if (plan == null || !Number.isFinite(Number(plan)) || Number(plan) <= 0) {
			return null;
		}
		if (fact == null || !Number.isFinite(Number(fact))) {
			return null;
		}
		return (Number(fact) / Number(plan)) * 100;
	});

	/** Прогноз к плану месяца, %: с бэка `forecastPercent`, иначе из сумм. */
	readonly monthlyForecastToPlanPct = computed((): number | null => {
		const m = this.salesMonthlyMetric();
		const plan = m?.planAmount ?? this.snapshotFirst()?.kpiBase?.salesMonthlyPlanAmount;
		if (plan == null || !Number.isFinite(Number(plan)) || Number(plan) <= 0) {
			return null;
		}
		const fp = m?.forecastPercent;
		if (fp != null && Number.isFinite(Number(fp))) {
			return Number(fp);
		}
		const forecast = m?.forecastFact ?? this.snapshotFirst()?.kpiBase?.salesForecastAmount;
		if (forecast == null || !Number.isFinite(Number(forecast)) || Number(forecast) < 0) {
			return null;
		}
		return (Number(forecast) / Number(plan)) * 100;
	});

	/** Календарный год ряда summary — как в KPI New для оси графика коррекции плана. */
	readonly reportCalendarYear = computed((): number => {
		const rows = this.dashboard().data?.summary ?? [];
		const withMonth = rows.filter((r): r is SaleSummary & { month: string } => !!r.month?.trim());
		if (!withMonth.length) {
			return new Date().getFullYear();
		}
		const sorted = [...withMonth].sort((a, b) => a.month.localeCompare(b.month));
		const y = Number.parseInt(sorted[0].month.slice(0, 4), 10);
		return Number.isFinite(y) && y >= 2000 && y <= 2100 ? y : new Date().getFullYear();
	});

	readonly planCorrectionKey = computed((): string | null => {
		const d = this.dashboard();
		if (d.loading || d.error || !d.data) {
			return null;
		}
		if (!this.canShowAbsoluteSums()) {
			return null;
		}
		const uid = parseInt(this.userId(), 10);
		const sid = this.employeeSectionId();
		if (!Number.isFinite(uid) || uid <= 0 || sid == null) {
			return null;
		}
		return `${this.reportCalendarYear()}|${uid}|${sid}`;
	});

	readonly monthlySalesChartOptions = computed((): EChartsOption | null => {
		const st = this.planCorrectionState();
		if (!this.canShowAbsoluteSums()) {
			return null;
		}
		if (st.loading || st.error != null || st.data == null || !st.data.rows?.length) {
			return null;
		}
		return buildManagerDashboardMonthlySalesEChartsOption(
			st.data,
			this.snapshotFirst() as ManagerSalesPlanSnapshotOutput | null,
			n => `${RUB0.format(Math.round(Number(n)))} ₽`,
		);
	});

	readonly monthlySalesChartAriaLabel = computed((): string => {
		const pc = this.planCorrectionState().data;
		if (!pc?.rows?.length) {
			return 'Нет данных по месяцам';
		}
		return planCorrectionChartAriaLabel(pc, n => `${RUB0.format(Math.round(Number(n)))} ₽`);
	});

	/** Алиас для `monthlySalesChartOptions` (устойчивость к HMR/устаревшему шаблону с `ytdChartOptions()`). */
	readonly ytdChartOptions = this.monthlySalesChartOptions;

	constructor() {
		effect(onCleanup => {
			const key = this.planCorrectionKey();
			if (key == null) {
				this.planCorrectionState.set({ loading: false, error: null, data: null });
				return;
			}
			const [yStr, uStr, sStr] = key.split('|');
			const year = Number(yStr);
			const userId = Number(uStr);
			const sectionId = Number(sStr);
			if (!Number.isFinite(year) || !Number.isFinite(userId) || !Number.isFinite(sectionId)) {
				return;
			}
			const rid = ++this.planCorrectionRequestId;
			this.planCorrectionState.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<{
					managerKpiPlanCorrectionRecommendations: ManagerKpiPlanCorrectionRecommendationsOutput | null;
				}>({
					query: KPI_PLAN_CORRECTION_RECOMMENDATIONS,
					variables: {
						filter: null,
						input: {
							year,
							mode: KpiPlanCorrectionMode.Employee,
							userId,
							sectionId,
						},
					},
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: r => {
						if (rid !== this.planCorrectionRequestId) {
							return;
						}
						const payload = r.data?.managerKpiPlanCorrectionRecommendations ?? null;
						if (payload != null) {
							this.planCorrectionState.set({ loading: false, error: null, data: payload });
						} else {
							this.planCorrectionState.set({
								loading: false,
								error: 'Сервер не вернул данные рекомендаций.',
								data: null,
							});
						}
					},
					error: () => {
						if (rid !== this.planCorrectionRequestId) {
							return;
						}
						this.planCorrectionState.set({
							loading: false,
							error: 'Не удалось загрузить рекомендации по плану.',
							data: null,
						});
					},
				});
			onCleanup(() => sub.unsubscribe());
		});

		// Заказы за сегодня: запрашиваем по clientIds портфеля после загрузки клиентов
		effect(onCleanup => {
			const clients = this.dashboard().data?.clients;
			if (!clients?.length) {
				this.ordersTodayState.set({ loading: false, error: null, data: [] });
				return;
			}
			const clientIds = clients.map(c => c.id).filter((id): id is number => id != null);
			if (!clientIds.length) {
				this.ordersTodayState.set({ loading: false, error: null, data: [] });
				return;
			}
			const { startIso, endIso } = getLocalCalendarDayBoundsIso();
			const rid = ++this.ordersTodayRequestId;
			this.ordersTodayState.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<{ orders: Array<{ id: number; dateCreate?: string | null; sum?: number | null; comment?: string | null; clientCompanyName?: string | null; itemsCount: number }> }>({
					query: MANAGER_DASHBOARD_ORDERS_TODAY,
					variables: { filter: { clientIds, dateFrom: startIso, dateTo: endIso, limit: 200 } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: r => {
						if (rid !== this.ordersTodayRequestId) return;
						this.ordersTodayState.set({ loading: false, error: null, data: r.data?.orders ?? [] });
					},
					error: (err: { message?: string }) => {
						if (rid !== this.ordersTodayRequestId) return;
						this.ordersTodayState.set({ loading: false, error: err?.message ?? 'Ошибка загрузки заказов', data: null });
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	monthlySalesChartTitle(): string {
		const y = this.reportCalendarYear();
		const du = this.displayUser();
		const name = userDisplayName(du).trim();
		return name
			? `План и факт продаж по месяцам, ${y} г. — ${name}`
			: `План и факт продаж по месяцам, ${y} г.`;
	}

	userPhotoUrl(u: UserOutput | null): string | null {
		return userPhotoUrl(u);
	}

	userDisplayName(u: UserOutput | null): string {
		return userDisplayName(u);
	}

	userInitial(u: UserOutput | null): string {
		return userInitial(u);
	}

	/** Подпись к фото в шапке для screen reader и при ошибке загрузки изображения. */
	managerPhotoAlt(u: UserOutput | null): string {
		const name = userDisplayName(u);
		return name ? `Фото: ${name}` : 'Фото сотрудника';
	}

	formatDurationSec(sec: number | null | undefined): string {
		return formatDurationSec(sec);
	}

	formatRub(n: number | null | undefined): string {
		if (n == null || !Number.isFinite(Number(n))) {
			return '—';
		}
		return `${RUB0.format(Math.round(Number(n)))} ₽`;
	}

	formatCallTime(iso: string | null | undefined): string {
		if (!iso) {
			return '';
		}
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) {
			return '';
		}
		return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
	}

	/** Подпись к звонку: клиент, иначе телефон. */
	callCounterpartyLabel(c: CallOutput): string {
		const company = c.client?.company?.name?.trim();
		if (company) {
			return company;
		}
		const phone = c.phoneNumber?.trim();
		if (phone) {
			return phone;
		}
		if (c.client?.id != null) {
			return `Клиент #${c.client.id}`;
		}
		return 'Без привязки';
	}

	todaySalesEmpty(): boolean {
		const kb = this.snapshotFirst()?.kpiBase;
		const fact = kb?.salesFactTodayAmount;
		return fact == null || !Number.isFinite(Number(fact)) || Number(fact) === 0;
	}

	monthlyPlanMissing(): boolean {
		const m = this.salesMonthlyMetric();
		const plan = m?.planAmount ?? this.snapshotFirst()?.kpiBase?.salesMonthlyPlanAmount;
		return plan == null || !Number.isFinite(Number(plan)) || Number(plan) <= 0;
	}

	stripWidthPct(): number {
		const pct = this.monthlyFactToPlanPct();
		return pct == null ? 0 : clampPct(pct);
	}

	/** Есть ли хотя бы один hit по аккаунтам клиента не старше 15 минут. */
	isClientOnlineByHit(iso: string | null | undefined): boolean {
		this.minuteTick();
		if (!iso) {
			return false;
		}
		const t = new Date(iso).getTime();
		if (Number.isNaN(t)) {
			return false;
		}
		return Date.now() - t <= LAST_HIT_ONLINE_MS;
	}

	/** Стили карточки канбана (рамка/тень); фон — `clientPipelineCardWarnBackground` как в KPI New. */
	clientPipelineCardHostClass(_client: ClientOutput): string {
		return 'mgr-pipeline-kanban-card kpi-new-card-interactive flex h-[9.25rem] cursor-default flex-col self-stretch rounded-xl border border-slate-200 bg-white p-3 px-3.5 shadow-md box-border';
	}

	/**
	 * Фон карточки канбана: та же логика альфы, что у сотрудников в KPI New (`kpiCardWarnSurfaceBackgroundFromForecastPct`),
	 * «хорошесть» p = ref − severity, severity из паузы (6 ступеней) и избытка g×f − D.
	 */
	clientPipelineCardWarnBackground(client: ClientOutput): string | null {
		const ref = KPI_CARD_WARN_ALPHA_REF_PCT;
		const s = pipelineClientDeviationSeverity(
			client.purchaseFrequency,
			client.monthsWithoutPurchase,
			client.monthsSinceCreation,
		);
		if (s <= 0) {
			return null;
		}
		const p = ref - Math.min(ref, s);
		return kpiWarnRgbaFromGoodnessP(p);
	}

	/** Месяцев с отгрузками за последние 12 мес. (для подписи на карточке). */
	pipelineMonthsWithSalesLabel(client: ClientOutput): string {
		return String(normPurchaseFreqMonths(client.purchaseFrequency));
	}

	/**
	 * Знаменатель «N/…» на карточке: месяцев в базе с регистрации, не более 12 (`monthsSinceCreation`).
	 * Если поля нет — 12. Совпадает с D в `pipelineClientDeviationSeverity`.
	 */
	pipelineTenureDenominatorMonths(client: ClientOutput): number {
		return driftCompareWindowMonths(client.monthsSinceCreation);
	}

	/** Месяцев без отгрузок в окне бэка — строка для карточки. */
	pipelineMonthsWithoutCaption(client: ClientOutput): string {
		if (client.monthsWithoutPurchase == null || !Number.isFinite(Number(client.monthsWithoutPurchase))) {
			return 'нет данных';
		}
		return `${client.monthsWithoutPurchase} мес.`;
	}

	formatCallLastDateLabel(iso: string | null | undefined): string {
		if (!iso) {
			return 'Нет звонков';
		}
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) {
			return '—';
		}
		return d.toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	/**
	 * Класс потенциала a/b/c — те же пороги, что поле `pontentialLabel` на бэкенде (ClientResolver).
	 */
	clientPotentialLetter(potential: number | null | undefined): 'a' | 'b' | 'c' | null {
		if (potential == null || !Number.isFinite(Number(potential))) {
			return null;
		}
		const p = Number(potential);
		if (p >= 500_000) {
			return 'a';
		}
		if (p >= 300_000) {
			return 'b';
		}
		return 'c';
	}

	/** Квадратный значок: цвета как у колонки «класс» в таблице клиентов (`cell-abc-*`). */
	clientPotentialBadgeClass(letter: 'a' | 'b' | 'c' | null): string {
		const base =
			'mgr-potential-badge flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[0.8125rem] font-bold leading-none text-white shadow-sm';
		if (letter === 'a') {
			return `${base} mgr-potential-badge--a`;
		}
		if (letter === 'b') {
			return `${base} mgr-potential-badge--b`;
		}
		if (letter === 'c') {
			return `${base} mgr-potential-badge--c`;
		}
		return '';
	}

	/** Короткая подпись для колонки «последняя активность» (портфель на портале). */
	formatLastActiveLabel(iso: string | null | undefined): string {
		this.minuteTick();
		if (!iso) {
			return 'нет данных';
		}
		const t = new Date(iso).getTime();
		if (Number.isNaN(t)) {
			return '—';
		}
		const diffMin = Math.floor((Date.now() - t) / 60_000);
		if (diffMin < 1) {
			return 'только что';
		}
		if (diffMin < 60) {
			return `${diffMin} мин назад`;
		}
		const diffH = Math.floor(diffMin / 60);
		if (diffH < 24) {
			return `${diffH} ч назад`;
		}
		return new Date(iso).toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	protected readonly Math = Math;
}
