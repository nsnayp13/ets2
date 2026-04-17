import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import type { EChartsOption } from 'echarts';
import { NgxEchartsModule } from 'ngx-echarts';
import { map, timer } from 'rxjs';

import type {
	CallOutput,
	ClientOutput,
	ManagerKpiMetricValuesOutput,
	SaleSummary,
	UserOutput,
} from '@common/back-gql/graphql';

import { KpiAnimatedMetricValueComponent } from '../../../admin-layout/pages/kpi-new-page/kpi-animated-metric-value.component';
import { environment } from '../../../../../environments/environment';
import { ManagerDashboardPageDataService } from './manager-dashboard-page-data.service';
import type { ManagerDashboardPageLoadState } from './manager-dashboard-page-data.service';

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

function monthLabelRu(monthKey: string): string {
	const d = new Date(`${monthKey}-01T12:00:00`);
	if (Number.isNaN(d.getTime())) {
		return monthKey.length >= 7 ? monthKey.slice(5, 7) : monthKey;
	}
	return d.toLocaleDateString('ru-RU', { month: 'short' });
}

function clampPct(n: number): number {
	if (!Number.isFinite(n)) {
		return 0;
	}
	return Math.min(100, Math.max(0, n));
}

/** Окно «клиент сейчас на портале» по последнему hit (синхрон с poll/refetch). */
const LAST_HIT_ONLINE_MS = 15 * 60 * 1000;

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
 * Базовая оценка «сколько месяцев без отгрузок ещё выглядит в ритме» при `f` месяцах с отгрузками за год.
 * `floor(12/f)` (не ниже 1) — чуть строже, чем `ceil`: при 10/12 и паузе 2 мес. не остаёмся в «ok» на грани.
 */
function expectedTypicalPauseFromYearlyFreq(f: number): number {
	if (f <= 0) {
		return 12;
	}
	return Math.max(1, Math.floor(12 / f));
}

/**
 * Подсветка: при f ≥ 3 сравниваем `g` с `typical = floor(12/f)` — розовый от границы, красный если длиннее на 1+.
 * При f < 3 — только абсолютные пороги по `g`.
 *
 * `purchaseFrequency` — месяцев с отгрузками за последние 12 мес.;
 * `monthsWithoutPurchase` — месяцев без отгрузок в 7-месячном окне (DataLoader на бэке).
 */
function purchaseDriftTone(
	purchaseFrequency: number | null | undefined,
	monthsWithoutPurchase: number | null | undefined,
): 'ok' | 'watch' | 'alert' {
	const f = normPurchaseFreqMonths(purchaseFrequency);
	const g = normMonthsWithoutPurchase(monthsWithoutPurchase);

	if (g >= 6) {
		return 'alert';
	}

	if (f >= 3) {
		const typical = expectedTypicalPauseFromYearlyFreq(f);
		if (g >= typical + 1) {
			return 'alert';
		}
		if (g >= typical) {
			return 'watch';
		}
		return 'ok';
	}

	if (g >= 5) {
		return 'alert';
	}
	if (g >= 4) {
		return 'watch';
	}
	if (f <= 1 && g >= 3) {
		return 'watch';
	}

	return 'ok';
}

function purchaseDriftRank(tone: 'ok' | 'watch' | 'alert'): number {
	return tone === 'alert' ? 2 : tone === 'watch' ? 1 : 0;
}

/** Сортировка внутри колонки канбана: сначала отклонения от паттерна, затем пауза, активность за год, звонок. */
function compareClientsInPurchasePipelineColumn(a: ClientOutput, b: ClientOutput): number {
	const rankDiff =
		purchaseDriftRank(purchaseDriftTone(b.purchaseFrequency, b.monthsWithoutPurchase)) -
		purchaseDriftRank(purchaseDriftTone(a.purchaseFrequency, a.monthsWithoutPurchase));
	if (rankDiff !== 0) {
		return rankDiff;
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

	readonly callsPreview = computed(() => this.callsSorted().slice(0, 8));

	readonly tasksPreview = computed(() => (this.dashboard().data?.tasks ?? []).slice(0, 15));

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

	/** Сумма реализаций за сегодня по клиенту (из `realizations`). */
	readonly salesTodayByClient = computed(() => {
		const rows = this.dashboard().data?.realizations ?? [];
		const acc = new Map<number, { name: string; sum: number }>();
		for (const r of rows) {
			const cid = r.client?.id;
			if (cid == null) {
				continue;
			}
			const name = r.client?.company?.name?.trim() || `Клиент #${cid}`;
			const cur = acc.get(cid);
			const add = Number(r.debit) || 0;
			acc.set(cid, { name, sum: (cur?.sum ?? 0) + add });
		}
		return [...acc.entries()]
			.map(([clientId, v]) => ({ clientId, ...v }))
			.sort((a, b) => b.sum - a.sum);
	});

	get salesTodayRows(): { clientId: number; name: string; sum: number }[] {
		const sig = this.salesTodayByClient;
		const raw = typeof sig === 'function' ? sig() : [];
		return Array.isArray(raw) ? raw : [];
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

	readonly ytdChartOptions = computed((): EChartsOption | null => {
		if (!this.canShowAbsoluteSums()) {
			return null;
		}
		const rows = this.dashboard().data?.summary ?? [];
		const withMonth = rows.filter((r): r is SaleSummary & { month: string } => !!r.month?.trim());
		if (!withMonth.length) {
			return null;
		}
		const sorted = [...withMonth].sort((a, b) => a.month!.localeCompare(b.month!));
		const categories = sorted.map(r => monthLabelRu(r.month!));
		const sums = sorted.map(r => Number(r.sum) || 0);
		return {
			animationDurationUpdate: 280,
			tooltip: {
				trigger: 'axis',
				axisPointer: { type: 'shadow' },
				formatter: (params: unknown) => {
					const arr = Array.isArray(params) ? params : [params];
					const first = arr[0] as { name?: string; value?: number } | undefined;
					if (!first?.name) {
						return '';
					}
					const v = first.value;
					const rub =
						v != null && Number.isFinite(Number(v)) ? `${RUB0.format(Math.round(Number(v)))} ₽` : '—';
					return `${first.name}<br/>${rub}`;
				},
			},
			grid: { left: 48, right: 12, top: 28, bottom: 28 },
			xAxis: {
				type: 'category',
				data: categories,
				axisLabel: { fontSize: 10, color: '#64748b', interval: 0 },
			},
			yAxis: {
				type: 'value',
				axisLabel: {
					fontSize: 10,
					color: '#64748b',
					formatter: (v: number) => RUB0.format(Math.round(v)),
				},
				splitLine: { lineStyle: { color: '#e2e8f0' } },
			},
			series: [
				{
					name: 'Продажи',
					type: 'bar',
					barMaxWidth: 22,
					itemStyle: { color: '#4c5057' },
					data: sums,
				},
			],
		};
	});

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

	/** Тон карточки канбана: пауза vs ожидаемая из `purchaseFrequency` (см. `purchaseDriftTone`). */
	clientPurchasePatternTone(client: ClientOutput): 'ok' | 'watch' | 'alert' {
		return purchaseDriftTone(client.purchaseFrequency, client.monthsWithoutPurchase);
	}

	/** Стили карточки клиента в канбане (KPI New + подсветка по паттерну покупок). */
	clientPipelineCardHostClass(client: ClientOutput): string {
		const tone = this.clientPurchasePatternTone(client);
		const base =
			'mgr-pipeline-kanban-card kpi-new-card-interactive flex h-[8.5rem] cursor-default flex-col self-stretch rounded-xl border border-slate-200 p-3 px-3.5 shadow-md box-border';
		if (tone === 'alert') {
			return `${base} bg-red-50/95`;
		}
		if (tone === 'watch') {
			return `${base} bg-rose-50/95`;
		}
		return `${base} bg-white`;
	}

	/** Месяцев с отгрузками за последние 12 мес. (для подписи на карточке). */
	pipelineMonthsWithSalesLabel(client: ClientOutput): string {
		return String(normPurchaseFreqMonths(client.purchaseFrequency));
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
