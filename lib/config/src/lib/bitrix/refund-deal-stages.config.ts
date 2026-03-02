import { BitrixDealCategory } from './deal-stages.config';

/** Воронка 30 — Заявки на возврат */
export const REFUND_DEAL_CATEGORY = BitrixDealCategory.REFUND_REQUESTS;

/**
 * Маппинг стадий воронки 30 → ID статуса RefundRequestStatusEntity
 * Ключ: STAGE_ID из Битрикс, значение: id из таблицы refund_request_status
 *
 * ВНИМАНИЕ: конкретные значения стадий (C30:NEW и т.д.) нужно
 * скорректировать после создания воронки в Битрикс24
 */
export const REFUND_DEAL_STAGE_TO_STATUS: Record<string, number> = {
	'C30:NEW': 1,
	'C30:PREPARATION': 2,
	'C30:PREPAYMENT_INVOICE': 3,
	'C30:EXECUTING': 4,
	'C30:WON': 5,
	'C30:LOSE': 6,
};

/**
 * Обратный маппинг: статус заявки → стадия сделки
 */
export const REFUND_STATUS_TO_DEAL_STAGE: Record<number, string> = Object.fromEntries(
	Object.entries(REFUND_DEAL_STAGE_TO_STATUS).map(([stage, statusId]) => [statusId, stage]),
);
