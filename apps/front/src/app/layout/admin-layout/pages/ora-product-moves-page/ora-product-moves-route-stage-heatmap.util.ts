import type { DefaultLabelFormatterCallbackParams, EChartsOption } from 'echarts';

const AXIS = '#64748b';

/** Ячейка: сумма/число карточек; withDeviationCount — сколько карточек с ненулевым отклонением в поле этапа. */
export type RouteStageCell = {
	sum: number;
	count: number;
	withDeviationCount: number;
};

/** Среднее для подписи и tooltip; 0 отображается как «0». */
function formatAvgLabel(v: number): string {
	if (!Number.isFinite(v)) return '';
	if (v === 0) return '0';
	const a = Math.abs(v);
	const sign = v > 0 ? '+' : '';
	if (a >= 10) return `${sign}${v.toFixed(1)}`;
	if (a >= 1) return `${sign}${v.toFixed(1)}`;
	return `${sign}${v.toFixed(2)}`;
}

function heatmapCellLabel(
	p: DefaultLabelFormatterCallbackParams,
	cells: ReadonlyArray<ReadonlyArray<RouteStageCell>>,
): string {
	const raw = p.data;
	if (raw == null || !Array.isArray(raw) || raw.length < 3) return '';
	const xi = raw[0] as number;
	const yi = raw[1] as number;
	const avg = raw[2] as number;
	if (typeof avg !== 'number' || !Number.isFinite(avg)) return '';
	const cell = cells[yi]?.[xi];
	const cnt = cell?.count ?? 0;
	const wd = cell?.withDeviationCount ?? 0;
	const pct = cnt > 0 ? Math.round((wd / cnt) * 100) : 0;
	const avgStr = formatAvgLabel(avg);
	return `${avgStr}, ${pct}%`;
}

/**
 * Тепловая карта: строки — направления (склад→склад), столбцы — этапы.
 * Цвет и подпись — по **среднему** дней на карточку (sum/count); в подсказке ещё сумма и число карточек.
 */
export function buildOraRouteStageHeatmapOption(input: {
	stageLabels: readonly string[];
	routes: readonly string[];
	cells: ReadonlyArray<ReadonlyArray<RouteStageCell>>;
}): EChartsOption {
	const { stageLabels, routes, cells } = input;
	if (!stageLabels.length || !routes.length || cells.length !== routes.length) {
		return {};
	}

	const heatData: [number, number, number][] = [];
	let vmin = Infinity;
	let vmax = -Infinity;
	for (let yi = 0; yi < routes.length; yi++) {
		const row = cells[yi];
		for (let xi = 0; xi < stageLabels.length; xi++) {
			const c = row[xi];
			const sum = c?.sum ?? 0;
			const cnt = c?.count ?? 0;
			const avg = cnt > 0 ? sum / cnt : 0;
			heatData.push([xi, yi, avg]);
			if (cnt > 0) {
				vmin = Math.min(vmin, avg);
				vmax = Math.max(vmax, avg);
			}
		}
	}
	if (!Number.isFinite(vmin) || !Number.isFinite(vmax)) {
		vmin = 0;
		vmax = 0;
	}
	const maxAbs = Math.max(Math.abs(vmin), Math.abs(vmax), 1);
	const vmMin = -maxAbs;
	const vmMax = maxAbs;

	const routeLabels = routes.map(r => (r.length > 126 ? `${r.slice(0, 124)}…` : r));
	const xData = [...stageLabels];
	const yData = [...routeLabels];

	return {
		color: ['#0f766e'],
		tooltip: {
			position: 'top',
			formatter: (params: unknown) => {
				const p = params as { data?: unknown };
				const d = p.data;
				if (!Array.isArray(d) || d.length < 3) return '';
				const xi = d[0] as number;
				const yi = d[1] as number;
				const avg = d[2] as number;
				const cell = cells[yi]?.[xi];
				const route = routes[yi] ?? '';
				const stage = stageLabels[xi] ?? '';
				const cnt = cell?.count ?? 0;
				const sum = cell?.sum ?? 0;
				if (cnt === 0) {
					return [
						`<strong>${route}</strong>`,
						`Этап: <strong>${stage}</strong>`,
						`<span style="color:#64748b">Нет перемещений на маршруте в выборке.</span>`,
					].join('<br/>');
				}
				const avgStr = formatAvgLabel(avg);
				const wd = cell?.withDeviationCount ?? 0;
				const pct = cnt > 0 ? Math.round((wd / cnt) * 100) : 0;
				return [
					`<strong>${route}</strong>`,
					`Этап: <strong>${stage}</strong>`,
					`Среднее по всем перемещениям маршрута: <strong>${avgStr}</strong> дн., с отклонением в поле: <strong>${pct}%</strong> (${wd} из ${cnt})`,
					`Перемещений (знаменатель): <strong>${cnt}</strong>`,
					`Сумма по полю (пусто считается 0): <strong>${Math.round(sum)}</strong> дн.`,
					`<span style="color:#64748b;font-size:11px">Цвет по среднему: минус — отставание, плюс — запас. % — доля карточек с ненулевым значением в поле.</span>`,
				].join('<br/>');
			},
		},
		grid: {
			left: 4,
			right: 12,
			top: 4,
			bottom: 48,
			containLabel: true,
		},
		xAxis: {
			type: 'category',
			data: xData,
			splitArea: { show: true },
			axisLabel: { color: AXIS, fontSize: 10, interval: 0, rotate: 22 },
		},
		yAxis: {
			type: 'category',
			data: yData,
			inverse: true,
			splitArea: { show: true },
			axisLabel: {
				color: AXIS,
				fontSize: 10,
				width: 300,
				lineHeight: 14,
				overflow: 'truncate',
				interval: 0,
			},
		},
		visualMap: {
			min: vmMin,
			max: vmMax,
			calculable: true,
			orient: 'horizontal',
			left: 'center',
			bottom: 4,
			text: [`+${vmMax.toFixed(2)} ср.`, `${vmMin.toFixed(2)} ср.`],
			textStyle: { fontSize: 10, color: AXIS },
			inRange: {
				/** Край — отставание / запас; центр (норма, ~0) — белый */
				color: ['#b91c1c', '#ffffff', '#15803d'],
			},
		},
		series: [
			{
				name: 'Среднее дн./карточку',
				type: 'heatmap',
				data: heatData,
				label: {
					show: true,
					fontSize: 10,
					color: '#1e293b',
					lineHeight: 14,
					formatter: (p: DefaultLabelFormatterCallbackParams) => heatmapCellLabel(p, cells),
				},
				emphasis: {
					itemStyle: { shadowBlur: 8, shadowColor: 'rgba(15, 23, 42, 0.25)' },
				},
			},
		],
	};
}
