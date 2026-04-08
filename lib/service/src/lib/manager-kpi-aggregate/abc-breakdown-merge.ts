/**
 * Разбор и склейка строк ABC с бэка (`A-4;B-3;C-1`, только ненулевые; N — без класса ABC).
 * Порт с фронта: `apps/front/.../kpi-page/abc-breakdown.util.ts`.
 */
const ABC_ORDER = ['A', 'B', 'C', 'N'] as const;
export type AbcBucketKey = (typeof ABC_ORDER)[number];

export type AbcBucket = Partial<Record<AbcBucketKey, number>>;

/** Делители фрагментов в одной строке (точка с запятой с бэка; «·» — устаревшая склейка команд). */
const ABC_FRAGMENT_SPLIT = /[;·\n]+/;

function isAbcKey(s: string): s is AbcBucketKey {
	return s === 'A' || s === 'B' || s === 'C' || s === 'N';
}

/** Парсит одну строку разбивки; при дубликатах букв в строке суммирует. */
export function parseAbcBreakdownString(s: string | null | undefined): AbcBucket {
	const out: AbcBucket = {};
	if (s == null) {
		return out;
	}
	const raw = String(s).trim();
	if (!raw) {
		return out;
	}
	for (const piece of raw.split(ABC_FRAGMENT_SPLIT)) {
		const t = piece.trim();
		if (!t) {
			continue;
		}
		const m = t.match(/^([ABCN])\s*-\s*(\d+)$/i);
		if (!m) {
			continue;
		}
		const letter = m[1].toUpperCase();
		if (!isAbcKey(letter)) {
			continue;
		}
		const n = Number(m[2]);
		if (!Number.isFinite(n)) {
			continue;
		}
		out[letter] = (out[letter] ?? 0) + n;
	}
	return out;
}

export function sumAbcBuckets(buckets: AbcBucket[]): AbcBucket {
	const out: AbcBucket = {};
	for (const b of buckets) {
		for (const k of ABC_ORDER) {
			const v = b[k];
			if (v != null && v > 0) {
				out[k] = (out[k] ?? 0) + v;
			}
		}
	}
	return out;
}

const NBSP = '\u00A0';

/** Только ненулевые, порядок A → B → C → N, перевод строки между элементами. */
export function formatAbcBreakdownMultiline(bucket: AbcBucket): string | null {
	const lines: string[] = [];
	for (const k of ABC_ORDER) {
		const n = bucket[k];
		if (n != null && n > 0) {
			lines.push(`${k}${NBSP}-${NBSP}${n}`);
		}
	}
	return lines.length ? lines.join('\n') : null;
}

export function mergeAbcBreakdownStrings(parts: (string | null | undefined)[]): string | null {
	const bucket = sumAbcBuckets(parts.map(parseAbcBreakdownString));
	return formatAbcBreakdownMultiline(bucket);
}
