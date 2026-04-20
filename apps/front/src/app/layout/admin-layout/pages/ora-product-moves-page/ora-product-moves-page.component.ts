import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	inject,
	signal,
	ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { DialogModule } from 'primeng/dialog';
import { Popover } from 'primeng/popover';
import { Select } from 'primeng/select';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs/operators';
import { NgxEchartsModule } from 'ngx-echarts';
import type { EChartsOption } from 'echarts';
import type { AdminDashOraProductMoveOutput, Query, UserOutput } from '@common/back-gql/graphql';
import { environment } from '../../../../../environments/environment';
import {
	ADMIN_DASH_ORA_PRODUCT_MOVES,
	ORA_MOVE_KANBAN_STATUS_COLUMNS,
} from './ora-product-moves-page.query';
import {
	buildOraRouteStageHeatmapOption,
	type RouteStageCell,
} from './ora-product-moves-route-stage-heatmap.util';

function emptyRouteStageCell(): RouteStageCell { 
	return { sum: 0, count: 0, withDeviationCount: 0 };
}

const KANBAN_STATUS_IDS = new Set(ORA_MOVE_KANBAN_STATUS_COLUMNS.map(c => c.id));

/**
 * Приводит значение отклонения к числу (в т.ч. строки из JSON/GraphQL), сохраняя знак.
 * Без этого отрицательные значения могли теряться или не сравниваться с числом.
 */
function toFiniteNumberOrNull(v: unknown): number | null {
	if (v == null) return null;
	if (typeof v === 'bigint') {
		const n = Number(v);
		return Number.isFinite(n) ? n : null;
	}
	if (typeof v === 'string' && v.trim() === '') return null;
	const n = typeof v === 'number' ? v : Number(v);
	if (!Number.isFinite(n)) return null;
	return n;
}

/**
 * Как `bitrixOptionalNumber` в `bitrix-move-handler.service.ts` (воронка MOVES):
 * `null` и `0` в Bitrix не отправляются (пустая строка) — для канбана это «нет значения».
 */
function deviantBitrixTruth(raw: number | null): number | null {
	if (raw == null || raw === 0) return null;
	return raw;
}

/**
 * `daysOverdue` в ETS ↔ **отклонение на текущем этапе** в Битрикс24, UF `UF_CRM_1772706649070`
 * (ненулевые значения, в т.ч. отрицательные — как в воронке MOVES).
 */
function resolveDaysOverdueBitrixTruth(move: AdminDashOraProductMoveOutput): number | null {
	return deviantBitrixTruth(toFiniteNumberOrNull(move.daysOverdue));
}

function warnLevelFromAbs(n: number): 1 | 2 | 3 {
	const x = Math.abs(n);
	if (x >= 3) return 3;
	if (x >= 2) return 2;
	return 1;
}

/**
 * Отклонение на текущем этапе = `daysOverdue` (то же, что красный круг и UF `UF_CRM_1772706649070` в Битрикс24).
 */
function deviationAtCurrentStage(move: AdminDashOraProductMoveOutput): number | null {
	return resolveDaysOverdueBitrixTruth(move);
}

/** Плановая дата завершения. */
function planDealEndMs(move: AdminDashOraProductMoveOutput): number | null {
	const d = move.datePlanDealEnd;
	if (d == null) return null;
	const t = new Date(d as string | Date).getTime();
	return Number.isFinite(t) ? t : null;
}

/** Скорректированная дата завершения (`date_fact_deal_end` в БД). */
function factDealEndMs(move: AdminDashOraProductMoveOutput): number | null {
	const d = move.dateFactDealEnd;
	if (d == null) return null;
	const t = new Date(d as string | Date).getTime();
	return Number.isFinite(t) ? t : null;
}

/** Для сортировки: скорректированная дата, иначе плановая. */
function completionSortMs(move: AdminDashOraProductMoveOutput): number | null {
	const f = factDealEndMs(move);
	if (f != null) return f;
	return planDealEndMs(move);
}

/**
 * Приоритет карточки для сортировки в колонке (по `daysOverdue` — отклонение на текущем этапе / UF в Битрикс24).
 */
function computeCardWarnLevel(move: AdminDashOraProductMoveOutput): 0 | 1 | 2 | 3 {
	const d = resolveDaysOverdueBitrixTruth(move);
	if (d == null) return 0;
	return warnLevelFromAbs(d);
}

/**
 * Раньше дата завершения (скорректированная, иначе плановая) — выше в списке. Без обеих — внизу группы.
 */
function compareByCompletionAsc(
	a: AdminDashOraProductMoveOutput,
	b: AdminDashOraProductMoveOutput,
): number {
	const ta = completionSortMs(a);
	const tb = completionSortMs(b);
	if (ta == null && tb == null) return 0;
	if (ta == null) return 1;
	if (tb == null) return -1;
	return ta - tb;
}

/**
 * Сортировка в колонке: 1) сильнее предупреждение — выше; 2) по дате завершения (скорректированной, иначе плановой) — ближе — выше.
 */
function compareMovesInKanbanColumn(
	a: AdminDashOraProductMoveOutput,
	b: AdminDashOraProductMoveOutput,
): number {
	const wa = computeCardWarnLevel(a);
	const wb = computeCardWarnLevel(b);
	if (wa !== wb) return wb - wa;
	return compareByCompletionAsc(a, b);
}

/** Поля `info` (JSON) для карточки — без дублирования GraphQL-типа. */
function moveInfoFields(info: AdminDashOraProductMoveOutput['info']): {
	numberDoc: string;
	sumDoc: number | null;
	warehouseSource: string;
	warehouseTarget: string;
	responsible: string;
	/** Дата документа (ISO), из 1С */
	dateDoc: string | null;
	/** Срок исполнения из info (ISO), если есть — ближе к «дате начала» воронки */
	dateExecution: string | null;
} {
	if (info == null || typeof info !== 'object' || Array.isArray(info)) {
		return {
			numberDoc: '',
			sumDoc: null,
			warehouseSource: '',
			warehouseTarget: '',
			responsible: '',
			dateDoc: null,
			dateExecution: null,
		};
	}
	const o = info as Record<string, unknown>;
	const num = o['sumDoc'];
	const sumDoc =
		typeof num === 'number' && Number.isFinite(num)
			? num
			: typeof num === 'string' && num !== ''
				? Number(num)
				: null;
	const rawNumberDoc = o['numberDoc'];
	const rawDateDoc = o['dateDoc'];
	const dateDoc =
		typeof rawDateDoc === 'string' && rawDateDoc.trim() !== '' ? rawDateDoc.trim() : null;
	const rawExec = o['dateExecution'];
	const dateExecution =
		typeof rawExec === 'string' && rawExec.trim() !== '' ? rawExec.trim() : null;
	return {
		numberDoc: typeof rawNumberDoc === 'string' ? rawNumberDoc : String(rawNumberDoc ?? ''),
		sumDoc: sumDoc != null && Number.isFinite(sumDoc) ? sumDoc : null,
		warehouseSource: typeof o['warehouseSource'] === 'string' ? o['warehouseSource'] : '',
		warehouseTarget: typeof o['warehouseTarget'] === 'string' ? o['warehouseTarget'] : '',
		responsible: typeof o['responsible'] === 'string' ? o['responsible'] : '',
		dateDoc,
		dateExecution,
	};
}

function parseGraphqlDate(value: unknown): Date | null {
	if (value == null) return null;
	if (value instanceof Date) {
		const t = value.getTime();
		return Number.isFinite(t) ? value : null;
	}
	if (typeof value === 'string' && value.trim() !== '') {
		const d = new Date(value);
		return Number.isFinite(d.getTime()) ? d : null;
	}
	return null;
}

/** Сравнение по календарному дню (локальная дата). */
function startOfLocalDayMs(d: Date): number {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

const ARRIVAL_MONTH_NAMES_RU = [
	'Январь',
	'Февраль',
	'Март',
	'Апрель',
	'Май',
	'Июнь',
	'Июль',
	'Август',
	'Сентябрь',
	'Октябрь',
	'Ноябрь',
	'Декабрь',
] as const;

const ARRIVAL_WEEKDAYS_RU_MON = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

/** Ключ дня в локальном календаре `yyyy-mm-dd`. */
function arrivalDayKey(d: Date): string {
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addCalendarMonths(y: number, m: number, delta: number): { y: number; m: number } {
	const d = new Date(y, m + delta, 1);
	return { y: d.getFullYear(), m: d.getMonth() };
}

/** Первый из трёх отображаемых месяцев — текущий календарный. */
function arrivalCalAnchorCurrentMonthFirst(): { y: number; m: number } {
	const n = new Date();
	return { y: n.getFullYear(), m: n.getMonth() };
}

type OraArrivalCalCell = {
	key: string;
	/** `null` — пустая ячейка выравнивания до/после месяца (число не показываем). */
	date: Date | null;
	count: number;
	isToday: boolean;
};

function buildArrivalMonthWeeks(
	year: number,
	month: number,
	counts: ReadonlyMap<string, number>,
): OraArrivalCalCell[][] {
	const today = new Date();
	const todayKey = arrivalDayKey(today);
	const first = new Date(year, month, 1);
	const pad = (first.getDay() + 6) % 7;
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const cells: OraArrivalCalCell[] = [];

	for (let i = 0; i < pad; i++) {
		cells.push({
			key: `${year}-${month}-L${i}`,
			date: null,
			count: 0,
			isToday: false,
		});
	}

	for (let d = 1; d <= daysInMonth; d++) {
		const date = new Date(year, month, d);
		const dk = arrivalDayKey(date);
		const count = counts.get(dk) ?? 0;
		cells.push({
			key: `${year}-${month}-D${d}`,
			date,
			count,
			isToday: dk === todayKey,
		});
	}

	let t = 0;
	while (cells.length % 7 !== 0) {
		cells.push({
			key: `${year}-${month}-T${t++}`,
			date: null,
			count: 0,
			isToday: false,
		});
	}

	const weeks: OraArrivalCalCell[][] = [];
	for (let i = 0; i < cells.length; i += 7) {
		weeks.push(cells.slice(i, i + 7));
	}

	while (weeks.length > 0 && weeks[weeks.length - 1].every(c => c.date === null)) {
		weeks.pop();
	}

	return weeks;
}

const DEVIANT_SEGMENTS: ReadonlyArray<{
	key: keyof Pick<
		AdminDashOraProductMoveOutput,
		| 'deviantDaysRequest'
		| 'deviantDaysPickingSource'
		| 'deviantDaysTransit'
		| 'deviantDaysAcceptanceTarget'
		| 'deviantDaysSendingToTk'
		| 'deviantDaysReceivedAtWarehouse'
	>;
	short: string;
}> = [
	{ key: 'deviantDaysRequest', short: 'Заявка' },
	{ key: 'deviantDaysPickingSource', short: 'Сборка' },
	{ key: 'deviantDaysTransit', short: 'Транспорт' },
	{ key: 'deviantDaysAcceptanceTarget', short: 'Приёмка' },
	{ key: 'deviantDaysSendingToTk', short: 'ТК' },
	{ key: 'deviantDaysReceivedAtWarehouse', short: 'Склад' },
];

@Component({
	selector: 'ets-ora-product-moves-page',
	standalone: true,
	imports: [CommonModule, FormsModule, TooltipModule, DialogModule, Popover, NgxEchartsModule, Select],
	templateUrl: './ora-product-moves-page.component.html',
	styleUrl: './ora-product-moves-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OraProductMovesPageComponent {
	private readonly apollo = inject(Apollo);
	private readonly destroyRef = inject(DestroyRef);

	@ViewChild('moveDatesPopover') private moveDatesPopover?: Popover;

	/** Сделка, для которой открыт popover со всеми датами. */
	readonly moveForDatesPopover = signal<AdminDashOraProductMoveOutput | null>(null);

	/** Для шаблона: дни просрочки как в Bitrix (ненулевые, в том числе отрицательные). */
	readonly daysOverdueBitrixTruth = resolveDaysOverdueBitrixTruth;

	readonly loading = signal(true);
	readonly error = signal<string | null>(null);
	readonly moves = signal<AdminDashOraProductMoveOutput[]>([]);

	/** Модальное окно с матрицей отклонений. */
	readonly heatmapDialogVisible = signal(false);

	openHeatmapDialog(): void {
		this.heatmapDialogVisible.set(true);
	}

	onHeatmapDialogVisible(visible: boolean): void {
		this.heatmapDialogVisible.set(visible);
	}

	/** После открытия диалога — пересчёт размеров ECharts (ngx-echarts слушает resize). */
	onHeatmapDialogShown(): void {
		requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
	}

	openMoveDatesPopover(event: Event, move: AdminDashOraProductMoveOutput): void {
		const target = event.currentTarget as HTMLElement | null;
		if (!target) return;
		this.moveForDatesPopover.set(move);
		queueMicrotask(() => this.moveDatesPopover?.toggle(event, target));
	}

	onMoveDatesPopoverHide(): void {
		this.moveForDatesPopover.set(null);
	}

	readonly columnsWithItems = computed(() => {
		const list = this.moves();
		const byStatus = new Map<number, AdminDashOraProductMoveOutput[]>();
		for (const m of list) {
			const rawSid = m.status?.id;
			if (rawSid == null) continue;
			const sid = typeof rawSid === 'number' ? rawSid : Number(rawSid);
			if (!Number.isFinite(sid)) continue;
			if (!KANBAN_STATUS_IDS.has(sid)) continue;
			const arr = byStatus.get(sid);
			if (arr) arr.push(m);
			else byStatus.set(sid, [m]);
		}
		return {
			columns: ORA_MOVE_KANBAN_STATUS_COLUMNS.map(col => {
				const items = [...(byStatus.get(col.id) ?? [])].sort(compareMovesInKanbanColumn);
				let sumDoc = 0;
				let sumDocNegativeDeviation = 0;
				let sumDocOverdue = 0;
				for (const m of items) {
					const s = moveInfoFields(m.info).sumDoc;
					if (s != null && Number.isFinite(s)) {
						sumDoc += s;
					}
					const dev = deviationAtCurrentStage(m);
					if (dev != null && dev < 0 && s != null && Number.isFinite(s)) {
						sumDocNegativeDeviation += s;
					}
					if (
						resolveDaysOverdueBitrixTruth(m) != null &&
						s != null &&
						Number.isFinite(s)
					) {
						sumDocOverdue += s;
					}
				}
				return { ...col, items, sumDoc, sumDocNegativeDeviation, sumDocOverdue };
			}),
		};
	});

	readonly deviantSegments = DEVIANT_SEGMENTS;

	/** Склад назначения для календаря «день в продажу»; пустая строка — все склады. */
	readonly arrivalDestWarehouse = signal<string>('');

	/** Первый из трёх отображаемых месяцев (год, месяц 0–11); по умолчанию — предыдущий от текущего (текущий = 2-й). */
	readonly arrivalCalViewStart = signal<{ y: number; m: number }>(arrivalCalAnchorCurrentMonthFirst());

	/** Варианты склада назначения из текущих перемещений. */
	readonly arrivalDestinationSelectOptions = computed(() => {
		const set = new Set<string>();
		for (const move of this.moves()) {
			const t = moveInfoFields(move.info).warehouseTarget?.trim() ?? '';
			if (t) set.add(t);
		}
		const sorted = [...set].sort((a, b) => a.localeCompare(b, 'ru'));
		return [
			{ label: 'Все склады', value: '' },
			...sorted.map(w => ({ label: w, value: w })),
		];
	});

	/** Число перемещений в «день в продажу» по дате завершения (с учётом фильтра по складу). */
	readonly arrivalHighlightDayCounts = computed(() => {
		const dest = this.arrivalDestWarehouse().trim();
		const map = new Map<string, number>();
		for (const move of this.moves()) {
			if (dest) {
				const wt = moveInfoFields(move.info).warehouseTarget?.trim() ?? '';
				if (wt !== dest) continue;
			}
			const d = this.moveGoodsArrivalDate(move);
			if (!d) continue;
			const key = arrivalDayKey(d);
			map.set(key, (map.get(key) ?? 0) + 1);
		}
		return map;
	});

	/** Максимум перемещений в один день (по текущему фильтру) — для шкалы «как GitHub contributions». */
	readonly arrivalHighlightMaxCount = computed(() => {
		let max = 0;
		for (const c of this.arrivalHighlightDayCounts().values()) {
			if (c > max) max = c;
		}
		return max;
	});

	/** Три месяца подряд для собственного календаря. */
	readonly arrivalCalPanels = computed(() => {
		const counts = this.arrivalHighlightDayCounts();
		const { y, m } = this.arrivalCalViewStart();
		return [0, 1, 2].map(shift => {
			const { y: yy, m: mm } = addCalendarMonths(y, m, shift);
			return {
				year: yy,
				month: mm,
				title: `${ARRIVAL_MONTH_NAMES_RU[mm]} ${yy}`,
				weeks: buildArrivalMonthWeeks(yy, mm, counts),
			};
		});
	});

	readonly arrivalWeekdayLabels = ARRIVAL_WEEKDAYS_RU_MON;

	/**
	 * Матрица «маршрут × этап»: среднее по **всем** перемещениям маршрута; пустое поле этапа вносит 0.
	 */
	readonly routeStageHeatmapOptions = computed<EChartsOption | null>(() => {
		const list = this.moves();
		if (!list.length) return null;
		const stageLabels = DEVIANT_SEGMENTS.map(s => s.short);
		const routeMap = new Map<string, Map<string, RouteStageCell>>();

		for (const m of list) {
			const inf = moveInfoFields(m.info);
			const route = `${inf.warehouseSource || '—'} → ${inf.warehouseTarget || '—'}`;
			let row = routeMap.get(route);
			if (!row) {
				row = new Map();
				routeMap.set(route, row);
			}
			for (const { key, short } of DEVIANT_SEGMENTS) {
				const v = toFiniteNumberOrNull(m[key]);
				const contrib = v ?? 0;
				const cell = row.get(short) ?? emptyRouteStageCell();
				cell.sum += contrib;
				cell.count += 1;
				if (v != null && Math.abs(v) > 0) {
					cell.withDeviationCount += 1;
				}
				row.set(short, cell);
			}
		}

		const scored = [...routeMap.entries()].map(([route, m]) => {
			let totalAbs = 0;
			for (const { sum } of m.values()) {
				totalAbs += Math.abs(sum);
			}
			return { route, map: m, totalAbs };
		});
		scored.sort((a, b) => b.totalAbs - a.totalAbs);
		const TOP_ROUTES = 14;
		const filtered = scored.filter(s => s.totalAbs > 0).slice(0, TOP_ROUTES);

		if (!filtered.length) return null;

		const routes = filtered.map(s => s.route);
		const cells: RouteStageCell[][] = filtered.map(({ route }) =>
			DEVIANT_SEGMENTS.map(({ short }) => {
				const c = routeMap.get(route)?.get(short);
				return c ?? emptyRouteStageCell();
			}),
		);

		return buildOraRouteStageHeatmapOption({ stageLabels, routes, cells });
	});

	/**
	 * Совпадает с {@link routeStageHeatmapOptions}: старые сборки / HMR иногда держат вызов
	 * `deviationStagesChartOptions()` в шаблоне — без алиаса будет runtime error.
	 */
	readonly deviationStagesChartOptions = this.routeStageHeatmapOptions;

	/** Заглушка под старый шаблон с вторым графиком (маршруты). */
	readonly deviationRoutesChartOptions = computed<EChartsOption | null>(() => null);

	constructor() {
		this.apollo
			.watchQuery<Pick<Query, 'adminDashOraProductMoves'>>({
				query: ADMIN_DASH_ORA_PRODUCT_MOVES,
				fetchPolicy: 'cache-and-network',
			})
			.valueChanges.pipe(
				map(r => ({
					loading: r.loading,
					err: r.error,
					data: r.data?.adminDashOraProductMoves,
				})),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(({ loading, err, data }) => {
				this.loading.set(loading);
				if (err) {
					this.error.set(err.message ?? 'Ошибка загрузки');
					return;
				}
				this.error.set(null);
				if (data != null) {
					this.moves.set(data);
					this.syncArrivalCalAnchorFromData();
				}
			});
	}

	/** Сдвинуть окно из трёх месяцев на ±1 месяц. */
	shiftArrivalCalMonths(delta: number): void {
		this.arrivalCalViewStart.update(v => addCalendarMonths(v.y, v.m, delta));
	}

	/** Выбор склада назначения: пересчитать подсветки и снова сбросить окно (текущий месяц первый). */
	onArrivalDestinationChange(value: string | null | undefined): void {
		this.arrivalDestWarehouse.set(value?.trim() ?? '');
		this.syncArrivalCalAnchorFromData();
	}

	/** При открытии / после загрузки и смене склада: первый месяц — текущий календарный. */
	private syncArrivalCalAnchorFromData(): void {
		this.arrivalCalViewStart.set(arrivalCalAnchorCurrentMonthFirst());
	}

	/**
	 * Доля l2 в color-mix 30…100%: линейно от `count/max`, но не слабее 30% (слабые дни не «белые»).
	 */
	arrivalCellHeatPct(count: number): number | null {
		const max = this.arrivalHighlightMaxCount();
		if (count <= 0 || max <= 0) return null;
		const t = Math.min(1, count / max);
		return 30 + t * 70;
	}

	/** Цвет цифры дня при подсветке «жары» (контраст к смеси l2 + белый). */
	arrivalDayInnerTextColor(count: number): string | null {
		const pct = this.arrivalCellHeatPct(count);
		if (pct == null) return null;
		return pct >= 56 ? 'rgb(255 255 255)' : 'rgb(26 31 36)';
	}

	/** Подсказка для ячейки календаря «день в продажу». */
	arrivalCellTooltip(count: number): string {
		if (count <= 0) return '';
		const max = this.arrivalHighlightMaxCount();
		return max > 0
			? `Перемещений в день в продажу: ${count} (макс. в выборке: ${max})`
			: `Перемещений в день в продажу: ${count}`;
	}

	moveInfoFields = moveInfoFields;

	userPhotoUrl(user: UserOutput | null | undefined): string | null {
		const fp = user?.photoFile?.filepath?.trim();
		if (!fp) return null;
		const base = environment.host.replace(/\/+$/, '');
		const path = fp.replace(/^\/+/, '');
		return `${base}/${path}`;
	}

	responsibleInitial(user: UserOutput | null | undefined): string {
		if (!user) return '?';
		const ln = user.lastName?.trim();
		if (ln && ln.length > 0) return ln.charAt(0).toUpperCase();
		const n = user.name?.trim();
		if (n && n.length > 0) return n.charAt(0).toUpperCase();
		return '?';
	}

	documentIdLabel(move: AdminDashOraProductMoveOutput): string {
		const id = move.documentId as bigint | number | string;
		if (typeof id === 'bigint') return id.toString();
		return String(id ?? '');
	}

	formatSum(value: number | null): string {
		if (value == null || !Number.isFinite(value)) return '—';
		return new Intl.NumberFormat('ru-RU', {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		}).format(value);
	}

	/** ID сделки в Битрикс24 из `move.bitrix.dealId`. */
	bitrixDealId(move: AdminDashOraProductMoveOutput): string | null {
		const b = move.bitrix;
		if (b == null || typeof b !== 'object' || Array.isArray(b)) return null;
		const raw = (b as Record<string, unknown>)['dealId'];
		if (typeof raw === 'string' && raw.trim() !== '') return raw.trim();
		if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
		return null;
	}

	/** URL карточки сделки на портале (как `/crm/deal/details/{id}/`). */
	bitrixDealUrl(move: AdminDashOraProductMoveOutput): string | null {
		const id = this.bitrixDealId(move);
		if (!id) return null;
		const rawBase = environment.bitrix24PortalBaseUrl?.trim() ?? '';
		if (!rawBase) return null;
		const base = rawBase.replace(/\/+$/, '');
		return `${base}/crm/deal/details/${id}/`;
	}

	/** Дата документа из `info.dateDoc`. */
	moveDateDoc(move: AdminDashOraProductMoveOutput): Date | null {
		const s = moveInfoFields(move.info).dateDoc;
		return s ? parseGraphqlDate(s) : null;
	}

	/**
	 * Дата начала / срок из воронки: `info.dateExecution`, иначе `deadline` (срок в БД).
	 */
	moveStartDate(move: AdminDashOraProductMoveOutput): Date | null {
		const ex = moveInfoFields(move.info).dateExecution;
		if (ex) return parseGraphqlDate(ex);
		return parseGraphqlDate(move.deadline);
	}

	moveDatePlanDealEnd(move: AdminDashOraProductMoveOutput): Date | null {
		return parseGraphqlDate(move.datePlanDealEnd);
	}

	/** Дата «день в продажу» (скорректированная дата завершения, иначе плановая). */
	moveGoodsArrivalDate(move: AdminDashOraProductMoveOutput): Date | null {
		return this.moveDateCorrectedDealEnd(move) ?? this.moveDatePlanDealEnd(move);
	}

	/** Скорректированная дата завершения (`dateFactDealEnd`). */
	moveDateCorrectedDealEnd(move: AdminDashOraProductMoveOutput): Date | null {
		return parseGraphqlDate(move.dateFactDealEnd);
	}

	/**
	 * В карточке показывать «→ скорректированную» только если факт есть и календарно не совпадает с планом
	 * (плана нет, а факт есть — тоже показываем).
	 */
	showCorrectedDealEndDiffersFromPlan(move: AdminDashOraProductMoveOutput): boolean {
		const corr = this.moveDateCorrectedDealEnd(move);
		if (corr == null) return false;
		const plan = this.moveDatePlanDealEnd(move);
		if (plan == null) return true;
		return startOfLocalDayMs(corr) !== startOfLocalDayMs(plan);
	}

	/** Скорректированная дата позже плановой (по календарному дню) — красный. */
	isCorrectedDealEndAfterPlan(move: AdminDashOraProductMoveOutput): boolean {
		const plan = this.moveDatePlanDealEnd(move);
		const corr = this.moveDateCorrectedDealEnd(move);
		if (plan == null || corr == null) return false;
		return startOfLocalDayMs(corr) > startOfLocalDayMs(plan);
	}

	/** Скорректированная дата раньше плановой — зелёный. */
	isCorrectedDealEndBeforePlan(move: AdminDashOraProductMoveOutput): boolean {
		const plan = this.moveDatePlanDealEnd(move);
		const corr = this.moveDateCorrectedDealEnd(move);
		if (plan == null || corr == null) return false;
		return startOfLocalDayMs(corr) < startOfLocalDayMs(plan);
	}

	/** Отклонение на текущем этапе: `daysOverdue` ↔ UF `UF_CRM_1772706649070` (Битрикс24). */
	stageDeviationAtCurrentStage(move: AdminDashOraProductMoveOutput): number | null {
		return deviationAtCurrentStage(move);
	}

	/** Текст для строки «Отклонение на текущем этапе» — явный «+» / «−». */
	stageDeviationText(stageDev: number): string {
		if (stageDev > 0) return `+${stageDev} дн.`;
		if (stageDev < 0) return `${stageDev} дн.`;
		return `0 дн.`;
	}

	/** Подпись для тултипа: статус сделки + UF в Битрикс24. */
	stageDeviationMetricLabel(move: AdminDashOraProductMoveOutput): string {
		const name = move.status?.name?.trim();
		const core = 'UF_CRM_1772706649070 · days_overdue';
		return name ? `${name} · ${core}` : core;
	}

	deviantChips(
		move: AdminDashOraProductMoveOutput,
	): { label: string; value: number; tooltip?: string }[] {
		const out: { label: string; value: number; tooltip?: string }[] = [];
		for (const { key, short } of DEVIANT_SEGMENTS) {
			const n = deviantBitrixTruth(toFiniteNumberOrNull(move[key]));
			if (n == null) continue;
			out.push({ label: short, value: n });
		}
		const cur = deviationAtCurrentStage(move);
		if (cur != null) {
			out.push({
				label: 'Текущий',
				value: cur,
				tooltip: `Отклонение на текущем этапе: ${this.stageDeviationMetricLabel(move)}`,
			});
		}
		const total = deviantBitrixTruth(toFiniteNumberOrNull(move.deviantDays));
		if (total != null) {
			out.push({ label: 'Итог', value: total });
		}
		return out;
	}

	/**
	 * Плюс — впереди графика (экономия), минус — опоздание.
	 */
	segmentTone(
		move: AdminDashOraProductMoveOutput,
		key: (typeof DEVIANT_SEGMENTS)[number]['key'],
	): 'neutral' | 'bad' | 'ok' {
		const n = deviantBitrixTruth(toFiniteNumberOrNull(move[key]));
		if (n == null) return 'neutral';
		if (n < 0) return 'bad';
		return 'ok';
	}
}
