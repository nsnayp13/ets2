import type {
	CallOutput,
	ClientOutput,
	ManagerKpiMetricValuesOutput,
	ManagerSalesPlanSnapshotOutput,
	RealizationOutput,
	TaskOutput,
	UserOutput,
} from '@common/back-gql/graphql';
import { environment } from '../../../../../environments/environment';

import type {
	CallsPeriod,
	ManagerDashboardCallsSummary,
	ManagerDashboardKpiCardVm,
	ManagerDashboardPortfolioVm,
	ManagerDashboardShipmentByClientRow,
	ManagerDashboardShipmentByDocRow,
	ManagerDashboardTaskVm,
	PortfolioBucket,
	PortfolioFocus,
	Tone,
} from './manager-dashboard.models';

const RUB0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const LAST_HIT_ONLINE_MS = 15 * 60 * 1000;
const KPI_CARD_WARN_ALPHA_REF_PCT = 99.99;

export const CALLS_PERIOD_LABELS: Record<CallsPeriod, string> = {
	today: 'Today',
	yesterday: 'Yesterday',
	last7: '7 days',
};

export const CALLS_PERIODS: CallsPeriod[] = ['today', 'yesterday', 'last7'];

export const PORTFOLIO_FILTER_LABELS: Record<PortfolioFocus, string> = {
	all: 'All clients',
	urgent: 'Urgent only',
	monitor: 'Monitor only',
};

export function getLocalCalendarDayBoundsIso(): { startIso: string; endIso: string } {
	const now = new Date();
	const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
	const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
	return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export function getCallsPeriodBounds(period: CallsPeriod): { startIso: string; endIso: string } {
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

export function userPhotoUrl(user: UserOutput | null | undefined): string | null {
	const fp = user?.photoFile?.filepath?.trim();
	if (!fp) return null;
	return filePublicUrl(fp);
}

export function userDisplayName(user: UserOutput | null | undefined): string {
	if (!user) return '';
	const fullName = user.fullName?.trim();
	if (fullName) return fullName;
	const parts = [user.lastName, user.name, user.secondName].map(part => part?.trim()).filter(Boolean);
	return parts.join(' ');
}

export function userInitial(user: UserOutput | null | undefined): string {
	const lastName = user?.lastName?.trim();
	if (lastName?.length) return lastName[0]!.toUpperCase();
	const firstName = user?.name?.trim();
	if (firstName?.length) return firstName[0]!.toUpperCase();
	return '?';
}

export function normalizeString(value: string | null | undefined, fallback = '—'): string {
	const normalized = value?.trim();
	return normalized && normalized.length ? normalized : fallback;
}

export function clampPct(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.min(100, Math.max(0, value));
}

export function formatRub(value: number | null | undefined): string {
	if (value == null || !Number.isFinite(Number(value))) return '—';
	return `${RUB0.format(Math.round(Number(value)))} ₽`;
}

export function formatDurationSec(value: number | null | undefined): string {
	if (value == null || !Number.isFinite(value) || value < 0) return '—';
	const minutes = Math.floor(value / 60);
	const seconds = value % 60;
	return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function formatTime(iso: string | null | undefined): string {
	if (!iso) return '';
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '';
	return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso: string | Date | null | undefined): string {
	if (!iso) return '—';
	const date = iso instanceof Date ? iso : new Date(iso);
	if (Number.isNaN(date.getTime())) return '—';
	return date.toLocaleString('ru-RU', {
		day: '2-digit',
		month: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
	});
}

export function formatDateShortTime(iso: string | null | undefined): string {
	if (!iso) return '';
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '';
	return date.toLocaleString('ru-RU', {
		day: '2-digit',
		month: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
	});
}

export function percentTone(percent: number | null | undefined): Tone {
	if (percent == null || !Number.isFinite(Number(percent))) return 'secondary';
	if (percent >= 100) return 'success';
	if (percent >= 75) return 'warn';
	return 'danger';
}

export function toneLabel(tone: Tone): string {
	switch (tone) {
		case 'success':
			return 'On track';
		case 'warn':
			return 'Watch';
		case 'danger':
			return 'Needs action';
		case 'contrast':
			return 'Hidden';
		default:
			return 'Monitor';
	}
}

export function tagSeverity(tone: Tone): 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
	return tone;
}

export function metricPercent(
	plan: number | null | undefined,
	fact: number | null | undefined,
): number | null {
	if (plan == null || !Number.isFinite(Number(plan)) || Number(plan) <= 0) return null;
	if (fact == null || !Number.isFinite(Number(fact))) return null;
	return (Number(fact) / Number(plan)) * 100;
}

export function monthStatusFromMetric(metric: ManagerKpiMetricValuesOutput | null): {
	label: string;
	tone: Tone;
	percent: number | null;
} {
	const percent =
		metric?.forecastPercent != null && Number.isFinite(Number(metric.forecastPercent))
			? Number(metric.forecastPercent)
			: metricPercent(metric?.planAmount, metric?.factAmount);
	const tone = percentTone(percent);
	return { label: toneLabel(tone), tone, percent };
}

export function buildKpiCards(
	snapshot: ManagerSalesPlanSnapshotOutput | null,
	canShowAbsoluteSums: boolean,
): ManagerDashboardKpiCardVm[] {
	const kb = snapshot?.kpiBase;
	const salesMetric = snapshot?.kpiMetrics?.salesMonthly ?? null;
	const callsPercent = metricPercent(kb?.callsCurrentBasePlanCount, kb?.callsCurrentBaseFactCount);
	const meetingsPercent = metricPercent(
		kb?.meetingsCurrentMonthAbcPlanCount,
		kb?.meetingsCurrentMonthAbcFactCount,
	);
	const salesTodayPercent = metricPercent(kb?.salesDailyPlanAmount, kb?.salesFactTodayAmount);

	return [
		{
			id: 'sales-today',
			label: 'Today sales',
			value: kb?.salesFactTodayAmount ?? null,
			displayValue: canShowAbsoluteSums ? formatRub(kb?.salesFactTodayAmount) : '—',
			detail: canShowAbsoluteSums
				? `Plan ${formatRub(kb?.salesDailyPlanAmount)}`
				: 'Amounts hidden for this section',
			percent: salesTodayPercent == null ? null : clampPct(salesTodayPercent),
			tone: canShowAbsoluteSums ? percentTone(salesTodayPercent) : 'contrast',
			masked: !canShowAbsoluteSums,
			mode: 'money',
		},
		{
			id: 'sales-month',
			label: 'Month sales',
			value: salesMetric?.factAmount ?? null,
			displayValue: canShowAbsoluteSums ? formatRub(salesMetric?.factAmount) : '—',
			detail:
				salesMetric?.planAmount != null
					? `${Math.round(metricPercent(salesMetric.planAmount, salesMetric.factAmount) ?? 0)}% of plan`
					: 'No monthly plan',
			percent:
				salesMetric?.planAmount != null
					? clampPct(metricPercent(salesMetric.planAmount, salesMetric.factAmount) ?? 0)
					: null,
			tone: canShowAbsoluteSums ? percentTone(metricPercent(salesMetric?.planAmount, salesMetric?.factAmount)) : 'contrast',
			masked: !canShowAbsoluteSums,
			mode: 'money',
		},
		{
			id: 'calls-base',
			label: 'Calls base',
			value: kb?.callsCurrentBaseFactCount ?? null,
			displayValue: `${kb?.callsCurrentBaseFactCount ?? 0}`,
			detail:
				kb?.callsCurrentBasePlanCount != null
					? `${kb?.callsCurrentBaseFactCount ?? 0}/${kb?.callsCurrentBasePlanCount}`
					: 'No base plan',
			percent: callsPercent == null ? null : clampPct(callsPercent),
			tone: percentTone(callsPercent),
			masked: false,
			mode: 'number',
		},
		{
			id: 'meetings-abc',
			label: 'ABC meetings',
			value: kb?.meetingsCurrentMonthAbcFactCount ?? null,
			displayValue: `${kb?.meetingsCurrentMonthAbcFactCount ?? '—'} / ${kb?.meetingsCurrentMonthAbcPlanCount ?? '—'}`,
			detail: 'Monthly ABC target',
			percent: meetingsPercent == null ? null : clampPct(meetingsPercent),
			tone: percentTone(meetingsPercent),
			masked: false,
			mode: 'number',
		},
	];
}

function normPurchaseFreqMonths(value: number | null | undefined): number {
	if (value == null || !Number.isFinite(Number(value))) return 0;
	return Math.max(0, Math.min(12, Math.floor(Number(value))));
}

function normMonthsWithoutPurchase(value: number | null | undefined): number {
	if (value == null || !Number.isFinite(Number(value))) return 0;
	return Math.max(0, Math.min(7, Math.floor(Number(value))));
}

function driftCompareWindowMonths(value: number | null | undefined): number {
	if (value == null || !Number.isFinite(Number(value))) return 12;
	return Math.min(12, Math.max(1, Math.floor(Number(value))));
}

function pipelineClientDeviationSeverity(
	purchaseFrequency: number | null | undefined,
	monthsWithoutPurchase: number | null | undefined,
	monthsSinceCreation: number | null | undefined,
): number {
	const f = normPurchaseFreqMonths(purchaseFrequency);
	const g = normMonthsWithoutPurchase(monthsWithoutPurchase);
	const d = driftCompareWindowMonths(monthsSinceCreation);
	if (g >= 6) return KPI_CARD_WARN_ALPHA_REF_PCT;
	if (f >= 3) {
		if (g * f <= d) return 0;
		const band = Math.min(5, g);
		const bandSeverity = (band / 5) * KPI_CARD_WARN_ALPHA_REF_PCT;
		const excess = g * f - d;
		const excessSeverity = Math.min(
			KPI_CARD_WARN_ALPHA_REF_PCT,
			(excess / Math.max(1, 6 * Math.max(f, 1))) * KPI_CARD_WARN_ALPHA_REF_PCT,
		);
		return Math.min(KPI_CARD_WARN_ALPHA_REF_PCT, bandSeverity * 0.45 + excessSeverity * 0.55);
	}
	if (g >= 5) return KPI_CARD_WARN_ALPHA_REF_PCT;
	return 0;
}

function bucketTone(bucket: PortfolioBucket): Tone {
	if (bucket === 'urgent') return 'danger';
	if (bucket === 'monitor') return 'warn';
	return 'success';
}

export function clientPotentialLetter(value: number | null | undefined): 'a' | 'b' | 'c' | null {
	if (value == null || !Number.isFinite(Number(value))) return null;
	const potential = Number(value);
	if (potential >= 500_000) return 'a';
	if (potential >= 300_000) return 'b';
	return 'c';
}

export function clientCallDaysAgo(iso: string | null | undefined): number | null {
	if (!iso) return null;
	const time = new Date(iso).getTime();
	if (Number.isNaN(time)) return null;
	return Math.floor((Date.now() - time) / 86_400_000);
}

export function portfolioCallAgeLabel(iso: string | null | undefined): string {
	const days = clientCallDaysAgo(iso);
	if (days == null) return 'звонков не было';
	if (days === 0) return 'сегодня';
	if (days === 1) return 'вчера';
	return `${days} дн. назад`;
}

export function isClientOnlineByHit(iso: string | null | undefined): boolean {
	if (!iso) return false;
	const time = new Date(iso).getTime();
	if (Number.isNaN(time)) return false;
	return Date.now() - time <= LAST_HIT_ONLINE_MS;
}

export function formatLastActiveLabel(iso: string | null | undefined): string {
	if (!iso) return 'нет данных';
	const time = new Date(iso).getTime();
	if (Number.isNaN(time)) return '—';
	const diffMin = Math.floor((Date.now() - time) / 60_000);
	if (diffMin < 1) return 'только что';
	if (diffMin < 60) return `${diffMin} мин. назад`;
	const diffHours = Math.floor(diffMin / 60);
	if (diffHours < 24) return `${diffHours} ч. назад`;
	return formatDateShortTime(iso);
}

export function buildPortfolioRows(
	clients: ClientOutput[],
	filter: PortfolioFocus,
): ManagerDashboardPortfolioVm[] {
	const score = (client: ClientOutput): number => {
		const months = normMonthsWithoutPurchase(client.monthsWithoutPurchase);
		const freq = normPurchaseFreqMonths(client.purchaseFrequency);
		const callAge = client.callLastDate
			? Math.floor((Date.now() - new Date(client.callLastDate).getTime()) / 86_400_000)
			: 999;
		return months * 4 + Math.min(callAge, 180) / 30 + (freq >= 3 ? months * 2 : 0);
	};

	const rows = [...clients]
		.sort((a, b) => score(b) - score(a))
		.map(client => {
			const severity = pipelineClientDeviationSeverity(
				client.purchaseFrequency,
				client.monthsWithoutPurchase,
				client.monthsSinceCreation,
			);
				let bucket: PortfolioBucket = 'stable';
				let bucketLabel = 'Стабильно';
				if (severity >= 85) {
					bucket = 'urgent';
					bucketLabel = 'Срочно';
				} else if (severity >= 55 || normMonthsWithoutPurchase(client.monthsWithoutPurchase) >= 2) {
					bucket = 'monitor';
					bucketLabel = 'Контроль';
			}
			return {
				id: client.id,
				name: client.company?.name?.trim() || `Client #${client.id}`,
				potentialLetter: clientPotentialLetter(client.potential),
				bucket,
				bucketLabel,
				tone: bucketTone(bucket),
				monthsWithoutPurchase: normMonthsWithoutPurchase(client.monthsWithoutPurchase),
				lastCallLabel: portfolioCallAgeLabel(client.callLastDate),
				lastActiveLabel: formatLastActiveLabel(client.lastActive),
				isOnline: isClientOnlineByHit(client.lastActive),
				severityPct: clampPct(severity),
			};
		});

	if (filter === 'urgent') return rows.filter(row => row.bucket === 'urgent');
	if (filter === 'monitor') return rows.filter(row => row.bucket !== 'stable');
	return rows;
}

export function buildTaskRows(tasks: TaskOutput[]): ManagerDashboardTaskVm[] {
	return [...tasks]
		.sort((a, b) => {
			if (a.outOfDate !== b.outOfDate) return a.outOfDate ? -1 : 1;
			const ta = a.dateDeadline ? new Date(a.dateDeadline).getTime() : Number.POSITIVE_INFINITY;
			const tb = b.dateDeadline ? new Date(b.dateDeadline).getTime() : Number.POSITIVE_INFINITY;
			return ta - tb;
		})
		.map(task => ({
			id: String(task.id),
			title: normalizeString(task.title, 'Задача'),
			clientName: normalizeString(task.clientName, 'Без клиента'),
			shortDescription: normalizeString(task.shortDescription ?? task.content, 'Без описания'),
			deadlineLabel: task.dateDeadline ? formatDateTime(task.dateDeadline) : 'Без срока',
			outOfDate: task.outOfDate,
			priorityTone: task.outOfDate ? 'danger' : task.dateDeadline ? 'warn' : 'secondary',
		}));
}

export function summarizeCalls(calls: CallOutput[]): ManagerDashboardCallsSummary {
	let totalDurationSec = 0;
	for (const call of calls) totalDurationSec += Number(call.duration) || 0;
	return {
		count: calls.length,
		totalDurationSec,
		avgDurationSec: calls.length ? Math.round(totalDurationSec / calls.length) : 0,
		latestCall: calls[0] ?? null,
	};
}

export function sortCalls(calls: CallOutput[]): CallOutput[] {
	return [...calls].sort((a, b) => {
		const ta = a.dateCreate ? new Date(a.dateCreate).getTime() : 0;
		const tb = b.dateCreate ? new Date(b.dateCreate).getTime() : 0;
		return tb - ta;
	});
}

export function callCounterpartyLabel(call: CallOutput): string {
	const company = call.client?.company?.name?.trim();
	if (company) return company;
	const phone = call.phoneNumber?.trim();
	if (phone) return phone;
	if (call.client?.id != null) return `Client #${call.client.id}`;
	return 'Unassigned';
}

export function buildShipmentsByClient(
	rows: RealizationOutput[],
): ManagerDashboardShipmentByClientRow[] {
	const acc = new Map<number, ManagerDashboardShipmentByClientRow>();
	for (const row of rows) {
		const clientId = row.client?.id;
		if (clientId == null) continue;
		const name = row.client?.company?.name?.trim() || `Client #${clientId}`;
		const current = acc.get(clientId);
		const amount = Number(row.debit) || 0;
		acc.set(clientId, {
			clientId,
			name,
			sum: (current?.sum ?? 0) + amount,
			docCount: (current?.docCount ?? 0) + 1,
		});
	}
	return [...acc.values()].sort((a, b) => b.sum - a.sum);
}

export function buildShipmentsByDoc(rows: RealizationOutput[]): ManagerDashboardShipmentByDocRow[] {
	return [...rows]
		.sort((a, b) => {
			const ta = a.period ? new Date(a.period).getTime() : 0;
			const tb = b.period ? new Date(b.period).getTime() : 0;
			return tb - ta;
		})
		.map(row => ({
			id: row.id,
			docName: normalizeString(row.docName, `Shipment #${row.id}`),
			clientName: row.client?.company?.name?.trim() || 'Unknown client',
			sum: Number(row.debit) || 0,
			dateLabel: formatDateShortTime(row.period),
		}));
}
