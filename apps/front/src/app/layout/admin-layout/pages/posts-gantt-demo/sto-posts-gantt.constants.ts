import type { PostDef } from './sto-posts-gantt.types';

/** Slots per workday: 09:00-17:59. */
export const HOURS_PER_DAY = 9;
export const START_HOUR = 9;
export const WORKDAY_END_HOUR_EXCLUSIVE = 18;

/**
 * Half a workday in slots.
 * Used as the gap between diagnostic and repair search when repair is not yet approved.
 */
export const HALF_WORKDAY_SLOTS = Math.floor(HOURS_PER_DAY / 2);

/** Visible gantt horizon: today plus 10 calendar days ahead. */
export const POSTS_GANTT_DAYS_BEFORE_TODAY = 0;
export const POSTS_GANTT_DAYS_AFTER_TODAY = 10;
export const POSTS_GANTT_VISIBLE_DAY_COUNT =
	POSTS_GANTT_DAYS_BEFORE_TODAY + 1 + POSTS_GANTT_DAYS_AFTER_TODAY;

/** Approval window after diagnostic in working hours. */
export const REPAIR_APPROVAL_AFTER_DIAGNOSTIC_WORK_HOURS = 4;
export const RESERVATION_CHECK_INTERVAL_MS = 5 * 1000;

export const DEFAULT_POSTS: PostDef[] = [
	{ id: 'post-1', name: 'Пост 1 Андреев А' },
	{ id: 'post-2', name: 'Пост 2 Солопов А' },
	{ id: 'post-3', name: 'Пост 3 Прохоренков А' },
	{ id: 'post-4', name: 'Пост 4 Шапкин И' },
	{ id: 'post-5', name: 'Пост 5 Горбачев Д' },
	{ id: 'post-6', name: 'Пост 6 Кузьмин И' },
];

export const COLORS: { id: string; value: string }[] = [
	{ id: 'indigo', value: '#4f46e5' },
	{ id: 'cyan', value: '#0891b2' },
	{ id: 'emerald', value: '#059669' },
	{ id: 'amber', value: '#d97706' },
	{ id: 'rose', value: '#e11d48' },
	{ id: 'violet', value: '#7c3aed' },
];
