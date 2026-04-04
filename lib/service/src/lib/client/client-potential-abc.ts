/**
 * Классификация по полю `potential` (тыс. руб. в числе: 500_000 = 500 т.р.).
 *
 * - **A** — ≥ 500 т.р.
 * - **B** — ≥ 300 т.р. и &lt; 500 т.р.
 * - **C** — &lt; 300 т.р.
 *
 * `potential == null` → null (не попадает в A/B/C в отчётах, где считают только A/B).
 */
export type ClientPotentialAbcClass = 'A' | 'B' | 'C';

const A_MIN = 500_000;
const B_MIN = 300_000;

export function getClientPotentialAbcClass(
	potential: number | null | undefined,
): ClientPotentialAbcClass | null {
	if (potential == null || Number.isNaN(potential)) {
		return null;
	}
	const p = potential;
	if (p >= A_MIN) {
		return 'A';
	}
	if (p >= B_MIN) {
		return 'B';
	}
	return 'C';
}
