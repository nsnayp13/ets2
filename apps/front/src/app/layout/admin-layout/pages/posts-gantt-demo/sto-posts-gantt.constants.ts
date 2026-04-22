import type { PostDef } from './sto-posts-gantt.types';

/** Слотов в сутки: 9:00–17:59 (18:00 в рабочий день не входит). */
export const HOURS_PER_DAY = 9;
export const START_HOUR = 9;
/** Не включаем в сетку (для подписей и согласованности с «до 18 не включая 18»). */
export const WORKDAY_END_HOUR_EXCLUSIVE = 18;
/**
 * Полдня в слотах: зазор между концом дефектовки и **поиском** слота ремонта в резерве,
 * если ремонт ещё не согласован (согласован — ремонт в план сразу после дефектовки).
 */
export const HALF_WORKDAY_SLOTS = Math.floor(HOURS_PER_DAY / 2);

/**
 * Горизонт диаграммы: начинаем с сегодняшнего дня и показываем ещё 10 календарных дней вперёд.
 */
export const POSTS_GANTT_DAYS_BEFORE_TODAY = 0;
export const POSTS_GANTT_DAYS_AFTER_TODAY = 10;
export const POSTS_GANTT_VISIBLE_DAY_COUNT =
	POSTS_GANTT_DAYS_BEFORE_TODAY + 1 + POSTS_GANTT_DAYS_AFTER_TODAY;
/**
 * Окно согласования ремонта после дефектовки: 4 рабочих часа, а не просто 4 астрономических.
 * Если рабочий день закончился, остаток переносится на следующий рабочий день с 09:00.
 */
export const REPAIR_APPROVAL_AFTER_DIAGNOSTIC_WORK_HOURS = 4;
export const RESERVATION_CHECK_INTERVAL_MS = 5 * 1000;

export const DEFAULT_POSTS: PostDef[] = [
	{ id: 'post-1', name: 'Пост 1' },
	{ id: 'post-2', name: 'Пост 2' },
];

export const COLORS: { id: string; value: string }[] = [
	{ id: 'indigo', value: '#4f46e5' },
	{ id: 'cyan', value: '#0891b2' },
	{ id: 'emerald', value: '#059669' },
	{ id: 'amber', value: '#d97706' },
	{ id: 'rose', value: '#e11d48' },
	{ id: 'violet', value: '#7c3aed' },
];
