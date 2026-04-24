import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import type { EChartsOption } from 'echarts';
import { NgxEchartsModule } from 'ngx-echarts';
import { map, timer } from 'rxjs';
import { AvatarModule } from 'primeng/avatar';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DividerModule } from 'primeng/divider';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';

import {
	type CallOutput,
	type ClientOutput,
	KpiPlanCorrectionMode,
	type ManagerKpiMetricValuesOutput,
	type ManagerKpiPlanCorrectionRecommendationsOutput,
	type ManagerSalesPlanSnapshotOutput,
	type SaleSummary,
	type TaskOutput,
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
	MANAGER_DASHBOARD_CALLS_WIDGET,
	MANAGER_DASHBOARD_OPEN_TASKS,
	MANAGER_DASHBOARD_ORDERS_TODAY,
} from './manager-dashboard-page.query';

const RUB0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

type CallsPeriod = 'today' | 'yesterday' | 'last7';
type Tone = 'success' | 'warn' | 'danger' | 'secondary' | 'contrast';
type PortfolioBucket = 'urgent' | 'monitor' | 'stable';

type ManagerDashboardAttentionItemVm = {
	label: string;
	value: string;
	detail: string;
	tone: Tone;
};

type ManagerDashboardKpiCardVm = {
	id: string;
	label: string;
	value: number | null;
	displayValue: string;
	detail: string;
	percent: number | null;
	tone: Tone;
	masked: boolean;
	mode?: 'money' | 'number';
};

type ManagerDashboardTaskVm = {
	id: string;
	title: string;
	clientName: string;
	shortDescription: string;
	deadlineLabel: string;
	outOfDate: boolean;
	priorityTone: Tone;
};

type ManagerDashboardPortfolioPriorityVm = {
	id: number;
	name: string;
	potentialLetter: 'a' | 'b' | 'c' | null;
	bucket: PortfolioBucket;
	bucketLabel: string;
	tone: Tone;
	monthsWithoutPurchase: number;
	lastCallLabel: string;
	lastActiveLabel: string;
	isOnline: boolean;
	severityPct: number;
};

type ManagerDashboardExecutionVm = {
	id: string;
	label: string;
	value: string;
	detail: string;
	tone: Tone;
};

type PrimaryAttentionVm =
	| {
			type: 'tasks';
			title: string;
			subtitle: string;
			tone: Tone;
			tasks: ManagerDashboardTaskVm[];
	  }
	| {
			type: 'portfolio';
			title: string;
			subtitle: string;
			tone: Tone;
			clients: ManagerDashboardPortfolioPriorityVm[];
	  }
	| {
			type: 'neutral';
			title: string;
			subtitle: string;
			tone: Tone;
	  };

function getCallsPeriodBounds(period: CallsPeriod): { startIso: string; endIso: string } {
	const now = new Date();
	if (period === 'today') return getLocalCalendarDayBoundsIso();
	if (period === 'yesterday') {
		const d = now.getDate() - 1;
		const start = new Date(now.getFullYear(), now.getMonth(), d, 0, 0, 0, 0);
		const end = new Date(now.getFullYear(), now.getMonth(), d, 23, 59, 59, 999);
		return { startIso: start.toISOString(), endIso: end.toISOString() };
	}
	const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
	const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
	return { startIso: start.toISOString(), endIso: end.toISOString() };
}

function filePublicUrl(filepath: string): string {
	const base = environment.host.replace(/\/+$/, '');
	const path = filepath.replace(/^\/+/, '');
	return `${base}/${path}`;
}

function userPhotoUrl(user: UserOutput | null | undefined): string | null {
	const fp = user?.photoFile?.filepath?.trim();
	if (!fp) return null;
	return filePublicUrl(fp);
}

function userDisplayName(user: UserOutput | null | undefined): string {
	if (!user) return '';
	const fn = user.fullName?.trim();
	if (fn) return fn;
	const parts = [user.lastName, user.name, user.secondName].map(s => s?.trim()).filter(Boolean);
	return parts.join(' ');
}

function userInitial(user: UserOutput | null | undefined): string {
	const ln = user?.lastName?.trim();
	if (ln?.length) return ln[0]!.toUpperCase();
	const n = user?.name?.trim();
	if (n?.length) return n[0]!.toUpperCase();
	return '?';
}

function formatDurationSec(sec: number | null | undefined): string {
	if (sec == null || !Number.isFinite(sec) || sec < 0) return '—';
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	return `${m}:${s.toString().padStart(2, '0')}`;
}

function clampPct(n: number): number {
	if (!Number.isFinite(n)) return 0;
	return Math.min(100, Math.max(0, n));
}

function normalizeString(v: string | null | undefined, fallback = '—'): string {
	const value = v?.trim();
	return value && value.length ? value : fallback;
}

function percentTone(percent: number | null | undefined): Tone {
	if (percent == null || !Number.isFinite(Number(percent))) return 'secondary';
	if (percent >= 100) return 'success';
	if (percent >= 75) return 'warn';
	return 'danger';
}

function toneLabel(tone: Tone): string {
	switch (tone) {
		case 'success': return 'On track';
		case 'warn': return 'Watch';
		case 'danger': return 'Needs action';
		case 'contrast': return 'Hidden';
		default: return 'Monitor';
	}
}

const LAST_HIT_ONLINE_MS = 15 * 60 * 1000;
const KPI_CARD_WARN_ALPHA_REF_PCT = 99.99;

function normPurchaseFreqMonths(v: number | null | undefined): number {
	if (v == null || !Number.isFinite(Number(v))) return 0;
	return Math.max(0, Math.min(12, Math.floor(Number(v))));
}

function normMonthsWithoutPurchase(v: number | null | undefined): number {
	if (v == null || !Number.isFinite(Number(v))) return 0;
	return Math.max(0, Math.min(7, Math.floor(Number(v))));
}

function driftCompareWindowMonths(monthsSinceCreation: number | null | undefined): number {
	if (monthsSinceCreation == null || !Number.isFinite(Number(monthsSinceCreation))) return 12;
	return Math.min(12, Math.max(1, Math.floor(Number(monthsSinceCreation))));
}

function pipelineClientDeviationSeverity(
	purchaseFrequency: number | null | undefined,
	monthsWithoutPurchase: number | null | undefined,
	monthsSinceCreation: number | null | undefined,
): number {
	const ref = KPI_CARD_WARN_ALPHA_REF_PCT;
	const f = normPurchaseFreqMonths(purchaseFrequency);
	const g = normMonthsWithoutPurchase(monthsWithoutPurchase);
	const d = driftCompareWindowMonths(monthsSinceCreation);
	if (g >= 6) return ref;
	if (f >= 3) {
		if (g * f <= d) return 0;
		const band = Math.min(5, g);
		const bandSeverity = (band / 5) * ref;
		const excess = g * f - d;
		const excessSeverity = Math.min(ref, (excess / Math.max(1, 6 * Math.max(f, 1))) * ref);
		return Math.min(ref, bandSeverity * 0.45 + excessSeverity * 0.55);
	}
	if (g >= 5) return ref;
	return 0;
}

function bucketTone(bucket: PortfolioBucket): Tone {
	if (bucket === 'urgent') return 'danger';
	if (bucket === 'monitor') return 'warn';
	return 'success';
}

@Component({
	selector: 'ets-manager-dashboard-page',
	standalone: true,
	imports: [
		CommonModule,
		NgxEchartsModule,
		KpiAnimatedMetricValueComponent,
		AvatarModule,
		ButtonModule,
		CardModule,
		DividerModule,
		ProgressBarModule,
		SkeletonModule,
		TagModule,
		Tabs,
		TabList,
		Tab,
		TabPanels,
		TabPanel,
	],
	providers: [ManagerDashboardPageDataService],
	templateUrl: './manager-dashboard-page.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManagerDashboardPageComponent {
	private readonly route = inject(ActivatedRoute);
	private readonly router = inject(Router);
	private readonly dashboardData = inject(ManagerDashboardPageDataService);
	private readonly apollo = inject(Apollo);
	private planCorrectionRequestId = 0;
	private ordersTodayRequestId = 0;
	private callsWidgetRequestId = 0;
	private tasksRequestId = 0;

	readonly ordersTodayState = signal<{
		loading: boolean;
		error: string | null;
		data: Array<{ id: number; dateCreate?: string | null; sum?: number | null; comment?: string | null; clientCompanyName?: string | null; itemsCount: number }> | null;
	}>({ loading: false, error: null, data: null });

	readonly planCorrectionState = signal<{
		loading: boolean;
		error: string | null;
		data: ManagerKpiPlanCorrectionRecommendationsOutput | null;
	}>({ loading: false, error: null, data: null });

	readonly tasksState = signal<{
		loading: boolean;
		error: string | null;
		data: TaskOutput[] | null;
	}>({ loading: false, error: null, data: null });

	readonly callsWidgetPeriod = signal<CallsPeriod>('today');

	readonly callsWidgetState = signal<{
		loading: boolean;
		error: string | null;
		data: CallOutput[] | null;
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

	private readonly minuteTick = toSignal(timer(0, 60_000), { initialValue: 0 });

	readonly snapshotFirst = computed(() => this.dashboard().data?.managerSalesPlanSnapshots?.[0] ?? null);

	readonly displayUser = computed((): UserOutput | null => {
		const snap = this.snapshotFirst();
		const user = this.dashboard().data?.user;
		return snap?.manager ?? user ?? null;
	});

	readonly employeeSectionId = computed((): number | null => {
		const id = this.displayUser()?.section?.id ?? this.displayUser()?.sectionId;
		if (id == null || !Number.isFinite(Number(id))) return null;
		return Number(id);
	});

	readonly canShowAbsoluteSums = computed((): boolean => {
		const sid = this.employeeSectionId();
		if (sid == null) return false;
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

	readonly callsTodayDurationStats = computed(() => {
		const calls = this.callsSorted();
		let total = 0;
		for (const c of calls) total += Number(c.duration) || 0;
		const count = calls.length;
		return { count, total, avg: count > 0 ? Math.round(total / count) : 0 };
	});

	readonly callsBaseMonthBarPct = computed((): number | null => {
		const kb = this.snapshotFirst()?.kpiBase;
		const plan = kb?.callsCurrentBasePlanCount;
		const fact = kb?.callsCurrentBaseFactCount;
		if (plan == null || fact == null) return null;
		const p = Number(plan);
		if (!Number.isFinite(p) || p <= 0) return null;
		const f = Number(fact);
		if (!Number.isFinite(f)) return null;
		return clampPct((f / p) * 100);
	});

	readonly meetingsAbcMonthBarPct = computed((): number | null => {
		const kb = this.snapshotFirst()?.kpiBase;
		const plan = kb?.meetingsCurrentMonthAbcPlanCount;
		const fact = kb?.meetingsCurrentMonthAbcFactCount;
		if (plan == null || fact == null) return null;
		const p = Number(plan);
		if (!Number.isFinite(p) || p <= 0) return null;
		const f = Number(fact);
		if (!Number.isFinite(f)) return null;
		return clampPct((f / p) * 100);
	});

	readonly callsWidgetDisplayData = computed((): CallOutput[] => {
		const period = this.callsWidgetPeriod();
		if (period === 'today') return this.callsSorted();
		const raw = this.callsWidgetState().data ?? [];
		return [...raw].sort((a, b) => {
			const ta = a.dateCreate ? new Date(a.dateCreate).getTime() : 0;
			const tb = b.dateCreate ? new Date(b.dateCreate).getTime() : 0;
			return tb - ta;
		});
	});

	readonly callsWidgetLoading = computed((): boolean => {
		const period = this.callsWidgetPeriod();
		return period === 'today' ? this.dashboard().loading : this.callsWidgetState().loading;
	});

	readonly callsWidgetError = computed((): string | null => {
		const period = this.callsWidgetPeriod();
		return period === 'today' ? this.dashboard().error : this.callsWidgetState().error;
	});

	readonly callsWidgetStats = computed(() => {
		const calls = this.callsWidgetDisplayData();
		let total = 0;
		for (const c of calls) total += Number(c.duration) || 0;
		const count = calls.length;
		return { count, total, avg: count > 0 ? Math.round(total / count) : 0 };
	});

	readonly latestCall = computed((): CallOutput | null => this.callsWidgetDisplayData()[0] ?? null);

	readonly ordersTodayTotals = computed(() => {
		const list = this.ordersTodayState().data ?? [];
		const sumTotal = list.reduce((acc, row) => acc + (Number(row.sum) || 0), 0);
		return { count: list.length, sumTotal };
	});

	readonly salesTodayByClient = computed(() => {
		const rows = this.dashboard().data?.realizations ?? [];
		const acc = new Map<number, { name: string; sum: number; docCount: number }>();
		for (const row of rows) {
			const cid = row.client?.id;
			if (cid == null) continue;
			const name = row.client?.company?.name?.trim() || `Client #${cid}`;
			const current = acc.get(cid);
			const add = Number(row.debit) || 0;
			acc.set(cid, {
				name,
				sum: (current?.sum ?? 0) + add,
				docCount: (current?.docCount ?? 0) + 1,
			});
		}
		return [...acc.entries()]
			.map(([clientId, value]) => ({ clientId, ...value }))
			.sort((a, b) => b.sum - a.sum);
	});

	get salesTodayRows(): Array<{ clientId: number; name: string; sum: number; docCount: number }> {
		return this.salesTodayByClient();
	}

	readonly salesTodayRealizationTotals = computed(() => {
		const rows = this.dashboard().data?.realizations ?? [];
		let sumTotal = 0;
		for (const row of rows) sumTotal += Number(row.debit) || 0;
		return { docTotal: rows.length, sumTotal };
	});

	get salesTodayTotals(): { docTotal: number; sumTotal: number } {
		return this.salesTodayRealizationTotals();
	}

	readonly salesMonthlyMetric = computed((): ManagerKpiMetricValuesOutput | null => {
		return this.snapshotFirst()?.kpiMetrics?.salesMonthly ?? null;
	});

	readonly monthlyFactToPlanPct = computed((): number | null => {
		const metric = this.salesMonthlyMetric();
		const plan = metric?.planAmount ?? this.snapshotFirst()?.kpiBase?.salesMonthlyPlanAmount;
		const fact = metric?.factAmount ?? this.snapshotFirst()?.kpiBase?.salesMonthlyFactAmount;
		if (plan == null || !Number.isFinite(Number(plan)) || Number(plan) <= 0) return null;
		if (fact == null || !Number.isFinite(Number(fact))) return null;
		return (Number(fact) / Number(plan)) * 100;
	});

	readonly monthlyForecastToPlanPct = computed((): number | null => {
		const metric = this.salesMonthlyMetric();
		const plan = metric?.planAmount ?? this.snapshotFirst()?.kpiBase?.salesMonthlyPlanAmount;
		if (plan == null || !Number.isFinite(Number(plan)) || Number(plan) <= 0) return null;
		const fp = metric?.forecastPercent;
		if (fp != null && Number.isFinite(Number(fp))) return Number(fp);
		const forecast = metric?.forecastFact ?? this.snapshotFirst()?.kpiBase?.salesForecastAmount;
		if (forecast == null || !Number.isFinite(Number(forecast)) || Number(forecast) < 0) return null;
		return (Number(forecast) / Number(plan)) * 100;
	});

	readonly reportCalendarYear = computed((): number => {
		const rows = this.dashboard().data?.summary ?? [];
		const withMonth = rows.filter((row): row is SaleSummary & { month: string } => !!row.month?.trim());
		if (!withMonth.length) return new Date().getFullYear();
		const sorted = [...withMonth].sort((a, b) => a.month.localeCompare(b.month));
		const year = Number.parseInt(sorted[0].month.slice(0, 4), 10);
		return Number.isFinite(year) && year >= 2000 && year <= 2100 ? year : new Date().getFullYear();
	});

	readonly planCorrectionKey = computed((): string | null => {
		const dash = this.dashboard();
		if (dash.loading || dash.error || !dash.data) return null;
		if (!this.canShowAbsoluteSums()) return null;
		const uid = parseInt(this.userId(), 10);
		const sid = this.employeeSectionId();
		if (!Number.isFinite(uid) || uid <= 0 || sid == null) return null;
		return `${this.reportCalendarYear()}|${uid}|${sid}`;
	});

	readonly monthlySalesChartOptions = computed((): EChartsOption | null => {
		const state = this.planCorrectionState();
		if (!this.canShowAbsoluteSums()) return null;
		if (state.loading || state.error != null || state.data == null || !state.data.rows?.length) return null;
		return buildManagerDashboardMonthlySalesEChartsOption(
			state.data,
			this.snapshotFirst() as ManagerSalesPlanSnapshotOutput | null,
			n => `${RUB0.format(Math.round(Number(n)))} ₽`,
		);
	});

	readonly monthlySalesChartAriaLabel = computed((): string => {
		const data = this.planCorrectionState().data;
		if (!data?.rows?.length) return 'No monthly sales data';
		return planCorrectionChartAriaLabel(data, n => `${RUB0.format(Math.round(Number(n)))} ₽`);
	});

	readonly taskQueue = computed((): ManagerDashboardTaskVm[] => {
		const tasks = [...(this.tasksState().data ?? [])];
		return tasks
			.sort((a, b) => {
				if (a.outOfDate !== b.outOfDate) return a.outOfDate ? -1 : 1;
				const ta = a.dateDeadline ? new Date(a.dateDeadline).getTime() : Number.POSITIVE_INFINITY;
				const tb = b.dateDeadline ? new Date(b.dateDeadline).getTime() : Number.POSITIVE_INFINITY;
				return ta - tb;
			})
			.slice(0, 7)
			.map(task => ({
				id: String(task.id),
				title: normalizeString(task.title, 'Task'),
				clientName: normalizeString(task.clientName, 'No client'),
				shortDescription: normalizeString(task.shortDescription ?? task.content, 'No description'),
				deadlineLabel: task.dateDeadline ? this.formatDateTime(task.dateDeadline) : 'No deadline',
				outOfDate: task.outOfDate,
				priorityTone: task.outOfDate ? 'danger' : task.dateDeadline ? 'warn' : 'secondary',
			}));
	});

	readonly overdueTaskCount = computed(() => (this.tasksState().data ?? []).filter(task => task.outOfDate).length);

	readonly portfolioPriorityRows = computed((): ManagerDashboardPortfolioPriorityVm[] => {
		this.minuteTick();
		const clients = [...(this.dashboard().data?.clients ?? [])];
		const score = (client: ClientOutput): number => {
			const months = normMonthsWithoutPurchase(client.monthsWithoutPurchase);
			const freq = normPurchaseFreqMonths(client.purchaseFrequency);
			const callAge = client.callLastDate
				? Math.floor((Date.now() - new Date(client.callLastDate).getTime()) / 86_400_000)
				: 999;
			return months * 4 + Math.min(callAge, 180) / 30 + (freq >= 3 ? months * 2 : 0);
		};
		return clients
			.sort((a, b) => score(b) - score(a))
			.map(client => {
				const severity = pipelineClientDeviationSeverity(
					client.purchaseFrequency,
					client.monthsWithoutPurchase,
					client.monthsSinceCreation,
				);
				let bucket: PortfolioBucket = 'stable';
				let bucketLabel = 'Stable';
				if (severity >= 85) {
					bucket = 'urgent';
					bucketLabel = 'Urgent';
				} else if (severity >= 55 || normMonthsWithoutPurchase(client.monthsWithoutPurchase) >= 2) {
					bucket = 'monitor';
					bucketLabel = 'Monitor';
				}
				return {
					id: client.id,
					name: client.company?.name?.trim() || `Client #${client.id}`,
					potentialLetter: this.clientPotentialLetter(client.potential),
					bucket,
					bucketLabel,
					tone: bucketTone(bucket),
					monthsWithoutPurchase: normMonthsWithoutPurchase(client.monthsWithoutPurchase),
					lastCallLabel: this.portfolioCallAgeLabel(client.callLastDate),
					lastActiveLabel: this.formatLastActiveLabel(client.lastActive),
					isOnline: this.isClientOnlineByHit(client.lastActive),
					severityPct: clampPct(severity),
				};
			});
	});

	readonly urgentPortfolioCount = computed(() => this.portfolioPriorityRows().filter(item => item.bucket === 'urgent').length);

	readonly attentionItems = computed((): ManagerDashboardAttentionItemVm[] => [
		{
			label: 'Overdue tasks',
			value: String(this.overdueTaskCount()),
			detail: this.overdueTaskCount() > 0 ? 'Assigned work needs immediate action' : 'No overdue tasks assigned',
			tone: this.overdueTaskCount() > 0 ? 'danger' : 'success',
		},
		{
			label: 'Urgent clients',
			value: String(this.urgentPortfolioCount()),
			detail: this.urgentPortfolioCount() > 0 ? 'High-risk portfolio accounts' : 'No urgent client drift',
			tone: this.urgentPortfolioCount() > 0 ? 'danger' : 'success',
		},
		{
			label: 'Calls today',
			value: String(this.callsTodayDurationStats().count),
			detail: `Avg ${formatDurationSec(this.callsTodayDurationStats().avg)}`,
			tone: this.callsTodayDurationStats().count > 0 ? 'success' : 'secondary',
		},
		{
			label: 'Orders today',
			value: String(this.ordersTodayTotals().count),
			detail: this.canShowAbsoluteSums() ? this.formatRub(this.ordersTodayTotals().sumTotal) : 'Amounts hidden',
			tone: this.ordersTodayTotals().count > 0 ? 'success' : 'secondary',
		},
		{
			label: 'Shipments today',
			value: String(this.salesTodayTotals.docTotal),
			detail: this.canShowAbsoluteSums() ? this.formatRub(this.salesTodayTotals.sumTotal) : 'Amounts hidden',
			tone: this.salesTodayTotals.docTotal > 0 ? 'success' : 'secondary',
		},
	]);

	readonly todayExecutionSummary = computed((): ManagerDashboardExecutionVm[] => [
		{
			id: 'calls',
			label: 'Calls',
			value: String(this.callsWidgetStats().count),
			detail: `${formatDurationSec(this.callsWidgetStats().avg)} avg · ${formatDurationSec(this.callsWidgetStats().total)} total`,
			tone: this.callsWidgetStats().count > 0 ? 'success' : 'secondary',
		},
		{
			id: 'orders',
			label: 'Orders',
			value: String(this.ordersTodayTotals().count),
			detail: this.canShowAbsoluteSums() ? this.formatRub(this.ordersTodayTotals().sumTotal) : 'Amounts hidden',
			tone: this.ordersTodayTotals().count > 0 ? 'success' : 'secondary',
		},
		{
			id: 'shipments',
			label: 'Shipments',
			value: String(this.salesTodayTotals.docTotal),
			detail: this.canShowAbsoluteSums() ? this.formatRub(this.salesTodayTotals.sumTotal) : 'Amounts hidden',
			tone: this.salesTodayTotals.docTotal > 0 ? 'success' : 'secondary',
		},
		{
			id: 'latest',
			label: 'Latest call',
			value: this.latestCall()?.dateCreate ? this.formatCallTime(this.latestCall()?.dateCreate) : 'No activity',
			detail: this.latestCall() ? this.callCounterpartyLabel(this.latestCall()!) : 'No calls in selected period',
			tone: this.latestCall() ? 'warn' : 'secondary',
		},
	]);

	readonly kpiCards = computed((): ManagerDashboardKpiCardVm[] => {
		const kb = this.snapshotFirst()?.kpiBase;
		const canShow = this.canShowAbsoluteSums();
		const salesTodayPlan = Number(kb?.salesDailyPlanAmount) || 0;
		const salesTodayFact = Number(kb?.salesFactTodayAmount) || 0;
		const salesTodayPercent = salesTodayPlan > 0 ? clampPct((salesTodayFact / salesTodayPlan) * 100) : null;
		return [
			{
				id: 'sales-today',
				label: 'Today sales',
				value: kb?.salesFactTodayAmount ?? null,
				displayValue: canShow ? this.formatRub(kb?.salesFactTodayAmount) : '—',
				detail: canShow
					? `Plan ${this.formatRub(kb?.salesDailyPlanAmount)}`
					: 'Amounts hidden for this section',
				percent: salesTodayPercent,
				tone: canShow ? (salesTodayPlan > 0 ? percentTone(salesTodayPercent) : salesTodayFact > 0 ? 'success' : 'secondary') : 'contrast',
				masked: !canShow,
				mode: 'money',
			},
			{
				id: 'sales-month',
				label: 'Month sales',
				value: this.salesMonthlyMetric()?.factAmount ?? null,
				displayValue: canShow ? this.formatRub(this.salesMonthlyMetric()?.factAmount) : '—',
				detail: this.monthlyFactToPlanPct() == null
					? 'No monthly plan'
					: `${Math.round(this.monthlyFactToPlanPct()!)}% of plan`,
				percent: this.monthlyFactToPlanPct() == null ? null : clampPct(this.monthlyFactToPlanPct()!),
				tone: canShow ? percentTone(this.monthlyFactToPlanPct()) : 'contrast',
				masked: !canShow,
				mode: 'money',
			},
			{
				id: 'calls-base',
				label: 'Calls base',
				value: this.callsTodayDurationStats().count,
				displayValue: String(this.callsTodayDurationStats().count),
				detail: kb?.callsCurrentBasePlanCount != null
					? `${kb?.callsCurrentBaseFactCount ?? 0}/${kb?.callsCurrentBasePlanCount}`
					: 'No base plan',
				percent: this.callsBaseMonthBarPct(),
				tone: percentTone(this.callsBaseMonthBarPct()),
				masked: false,
				mode: 'number',
			},
			{
				id: 'meetings-abc',
				label: 'ABC meetings',
				value: kb?.meetingsCurrentMonthAbcFactCount ?? null,
				displayValue: `${kb?.meetingsCurrentMonthAbcFactCount ?? '—'} / ${kb?.meetingsCurrentMonthAbcPlanCount ?? '—'}`,
				detail: 'Monthly ABC meeting target',
				percent: this.meetingsAbcMonthBarPct(),
				tone: percentTone(this.meetingsAbcMonthBarPct()),
				masked: false,
				mode: 'number',
			},
		];
	});

	readonly performanceNarrative = computed(() => ({
		monthStatusTone: percentTone(this.monthlyFactToPlanPct()),
		monthStatusLabel: toneLabel(percentTone(this.monthlyFactToPlanPct())),
		forecastLabel: this.monthlyForecastToPlanPct() == null ? 'No forecast' : `${Math.round(this.monthlyForecastToPlanPct()!)}% forecast`,
		planValue: this.canShowAbsoluteSums() ? this.formatRub(this.salesMonthlyMetric()?.planAmount) : '—',
		factValue: this.canShowAbsoluteSums() ? this.formatRub(this.salesMonthlyMetric()?.factAmount) : '—',
		forecastValue: this.canShowAbsoluteSums() ? this.formatRub(this.salesMonthlyMetric()?.forecastFact) : '—',
		completionPercent: this.monthlyFactToPlanPct() == null ? 0 : clampPct(this.monthlyFactToPlanPct()!),
	}));

	readonly primaryAttention = computed((): PrimaryAttentionVm => {
		if (this.overdueTaskCount() > 0) {
			return {
				type: 'tasks',
				title: 'Assigned work needs attention',
				subtitle: 'Overdue tasks are surfaced first so the manager can unblock execution immediately.',
				tone: 'danger',
				tasks: this.taskQueue().slice(0, 5),
			};
		}
		if (this.urgentPortfolioCount() > 0) {
			return {
				type: 'portfolio',
				title: 'Urgent portfolio risk',
				subtitle: 'These clients show the strongest drift and should be contacted before the day closes.',
				tone: 'warn',
				clients: this.portfolioPriorityRows().filter(item => item.bucket === 'urgent').slice(0, 4),
			};
		}
		return {
			type: 'neutral',
			title: 'Execution is on track',
			subtitle: 'No overdue tasks or urgent portfolio risks are detected right now.',
			tone: 'success',
		};
	});

	readonly primaryAttentionTasks = computed(() => {
		const attention = this.primaryAttention();
		return attention.type === 'tasks' ? attention.tasks : [];
	});

	readonly primaryAttentionClients = computed(() => {
		const attention = this.primaryAttention();
		return attention.type === 'portfolio' ? attention.clients : [];
	});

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
			if (!Number.isFinite(year) || !Number.isFinite(userId) || !Number.isFinite(sectionId)) return;
			const rid = ++this.planCorrectionRequestId;
			this.planCorrectionState.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<{
					managerKpiPlanCorrectionRecommendations: ManagerKpiPlanCorrectionRecommendationsOutput | null;
				}>({
					query: KPI_PLAN_CORRECTION_RECOMMENDATIONS,
					variables: {
						filter: null,
						input: { year, mode: KpiPlanCorrectionMode.Employee, userId, sectionId },
					},
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (rid !== this.planCorrectionRequestId) return;
						const payload = response.data?.managerKpiPlanCorrectionRecommendations ?? null;
						if (payload != null) {
							this.planCorrectionState.set({ loading: false, error: null, data: payload });
						} else {
							this.planCorrectionState.set({ loading: false, error: 'No chart data available.', data: null });
						}
					},
					error: () => {
						if (rid !== this.planCorrectionRequestId) return;
						this.planCorrectionState.set({ loading: false, error: 'Failed to load chart data.', data: null });
					},
				});
			onCleanup(() => sub.unsubscribe());
		});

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
					next: response => {
						if (rid !== this.ordersTodayRequestId) return;
						this.ordersTodayState.set({ loading: false, error: null, data: response.data?.orders ?? [] });
					},
					error: (err: { message?: string }) => {
						if (rid !== this.ordersTodayRequestId) return;
						this.ordersTodayState.set({ loading: false, error: err?.message ?? 'Orders failed to load', data: null });
					},
				});
			onCleanup(() => sub.unsubscribe());
		});

		effect(onCleanup => {
			const period = this.callsWidgetPeriod();
			if (period === 'today') {
				this.callsWidgetState.set({ loading: false, error: null, data: null });
				return;
			}
			const uid = parseInt(this.userId(), 10);
			if (!Number.isFinite(uid) || uid <= 0) return;
			const { startIso, endIso } = getCallsPeriodBounds(period);
			const rid = ++this.callsWidgetRequestId;
			this.callsWidgetState.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<{ calls: CallOutput[] }>({
					query: MANAGER_DASHBOARD_CALLS_WIDGET,
					variables: { filter: { userIds: [uid], period: [startIso, endIso], limit: 500 } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (rid !== this.callsWidgetRequestId) return;
						this.callsWidgetState.set({ loading: false, error: null, data: response.data?.calls ?? [] });
					},
					error: (err: { message?: string }) => {
						if (rid !== this.callsWidgetRequestId) return;
						this.callsWidgetState.set({ loading: false, error: err?.message ?? 'Calls failed to load', data: null });
					},
				});
			onCleanup(() => sub.unsubscribe());
		});

		effect(onCleanup => {
			const uid = parseInt(this.userId(), 10);
			if (!Number.isFinite(uid) || uid <= 0) {
				this.tasksState.set({ loading: false, error: null, data: null });
				return;
			}
			const rid = ++this.tasksRequestId;
			this.tasksState.set({ loading: true, error: null, data: null });
			const sub = this.apollo
				.query<{ tasks: TaskOutput[] }>({
					query: MANAGER_DASHBOARD_OPEN_TASKS,
					variables: { filter: { userIds: [uid], closed: false } },
					fetchPolicy: 'network-only',
				})
				.subscribe({
					next: response => {
						if (rid !== this.tasksRequestId) return;
						this.tasksState.set({ loading: false, error: null, data: response.data?.tasks ?? [] });
					},
					error: (err: { message?: string }) => {
						if (rid !== this.tasksRequestId) return;
						this.tasksState.set({ loading: false, error: err?.message ?? 'Tasks failed to load', data: null });
					},
				});
			onCleanup(() => sub.unsubscribe());
		});
	}

	setPeriod(period: CallsPeriod): void {
		this.callsWidgetPeriod.set(period);
	}

	openOrder(orderId: number): void {
		void this.router.navigate(['/layout/admin/orders'], { queryParams: { id: orderId } });
	}

	openTask(taskId: string): void {
		void this.router.navigate(['/layout/admin/task', taskId]);
	}

	openTasksPage(): void {
		void this.router.navigate(['/layout/admin/tasks']);
	}

	userPhotoUrl(user: UserOutput | null): string | null {
		return userPhotoUrl(user);
	}

	userDisplayName(user: UserOutput | null): string {
		return userDisplayName(user);
	}

	userInitial(user: UserOutput | null): string {
		return userInitial(user);
	}

	managerPhotoAlt(user: UserOutput | null): string {
		const name = userDisplayName(user);
		return name ? `Photo: ${name}` : 'Employee photo';
	}

	formatRub(value: number | null | undefined): string {
		if (value == null || !Number.isFinite(Number(value))) return '—';
		return `${RUB0.format(Math.round(Number(value)))} ₽`;
	}

	formatDurationSec(value: number | null | undefined): string {
		return formatDurationSec(value);
	}

	formatCallTime(iso: string | null | undefined): string {
		if (!iso) return '';
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return '';
		return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
	}

	formatCallDateFull(iso: string | null | undefined): string {
		if (!iso) return '';
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return '';
		return d.toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	formatDateTime(iso: string | Date | null | undefined): string {
		if (!iso) return '—';
		const d = iso instanceof Date ? iso : new Date(iso);
		if (Number.isNaN(d.getTime())) return '—';
		return d.toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	callCounterpartyLabel(call: CallOutput): string {
		const company = call.client?.company?.name?.trim();
		if (company) return company;
		const phone = call.phoneNumber?.trim();
		if (phone) return phone;
		if (call.client?.id != null) return `Client #${call.client.id}`;
		return 'Unassigned';
	}

	tagSeverity(tone: Tone): 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
		return tone;
	}

	toneLabel(tone: Tone): string {
		return toneLabel(tone);
	}

	toneClass(tone: Tone): string {
		return tone;
	}

	chipToneClass(tone: Tone): string {
		return tone;
	}

	priorityMeterClass(bucket: PortfolioBucket): string {
		return bucket;
	}

	todaySalesStatus(): { label: string; tone: Tone } {
		const card = this.kpiCards().find(item => item.id === 'sales-today');
		return {
			label: card ? toneLabel(card.tone) : 'Monitor',
			tone: card?.tone ?? 'secondary',
		};
	}

	executionHeadline(): string {
		if (this.overdueTaskCount() > 0) return 'Overdue work needs attention';
		if (this.urgentPortfolioCount() > 0) return 'Urgent clients need follow-up';
		if (this.ordersTodayTotals().count + this.salesTodayTotals.docTotal + this.callsTodayDurationStats().count === 0) {
			return 'Quiet operating window';
		}
		return 'Daily execution is in motion';
	}

	monthlySalesChartTitle(): string {
		const year = this.reportCalendarYear();
		const user = this.displayUser();
		const name = userDisplayName(user).trim();
		return name ? `Monthly sales plan vs fact, ${year} — ${name}` : `Monthly sales plan vs fact, ${year}`;
	}

	clientPotentialLetter(potential: number | null | undefined): 'a' | 'b' | 'c' | null {
		if (potential == null || !Number.isFinite(Number(potential))) return null;
		const p = Number(potential);
		if (p >= 500_000) return 'a';
		if (p >= 300_000) return 'b';
		return 'c';
	}

	clientCallDaysAgo(iso: string | null | undefined): number | null {
		if (!iso) return null;
		const t = new Date(iso).getTime();
		if (Number.isNaN(t)) return null;
		return Math.floor((Date.now() - t) / 86_400_000);
	}

	portfolioCallAgeLabel(iso: string | null | undefined): string {
		const days = this.clientCallDaysAgo(iso);
		if (days == null) return 'No calls';
		if (days === 0) return 'Today';
		if (days === 1) return 'Yesterday';
		return `${days} days ago`;
	}

	isClientOnlineByHit(iso: string | null | undefined): boolean {
		this.minuteTick();
		if (!iso) return false;
		const t = new Date(iso).getTime();
		if (Number.isNaN(t)) return false;
		return Date.now() - t <= LAST_HIT_ONLINE_MS;
	}

	formatLastActiveLabel(iso: string | null | undefined): string {
		this.minuteTick();
		if (!iso) return 'No data';
		const t = new Date(iso).getTime();
		if (Number.isNaN(t)) return '—';
		const diffMin = Math.floor((Date.now() - t) / 60_000);
		if (diffMin < 1) return 'Just now';
		if (diffMin < 60) return `${diffMin} min ago`;
		const diffH = Math.floor(diffMin / 60);
		if (diffH < 24) return `${diffH}h ago`;
		return new Date(iso).toLocaleString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
		});
	}

	readonly CALLS_PERIOD_LABELS: Record<CallsPeriod, string> = {
		today: 'Today',
		yesterday: 'Yesterday',
		last7: '7 days',
	};

	readonly CALLS_PERIODS: CallsPeriod[] = ['today', 'yesterday', 'last7'];

	protected readonly Math = Math;
}
