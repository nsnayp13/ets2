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

export const PLANNING_DAYS = 8;

/**
 * Демо СТО + снимок Bitrix: якорная дата «сегодня» на диаграмме.
 * До якоря — рабочие дни «уже прошли» (согласование, завершённая дефектовка под ремонт);
 * с якоря — планируемая дефектовка по первым трем колонкам Kanban и ремонт «в ремонте».
 */
export const STO_DEMO_ANCHOR_DATE = new Date(2026, 3, 13);
/** Рабочих дней до якоря (включительно не заходя на понедельник 13.04 — только строго раньше). */
export const STO_DEMO_PAST_BUSINESS_DAYS = 5;
/** Рабочих дней начиная с якоря (13.04 и далее). */
export const STO_DEMO_FORWARD_BUSINESS_DAYS = 12;
/**
 * Окно согласования ремонта **после завершённой дефектовки**: `repairApprovalExpiresAt` выставляется
 * только тогда (слот ремонта может быть в резерве с приёма заявки, но таймер «до снятия» — нет).
 */
export const REPAIR_APPROVAL_AFTER_DIAGNOSTIC_MS = 7 * 60 * 60 * 1000;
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
