import { BitrixDealCategory } from './deal-stages.config';

/** Воронка 30 — Заявки на возврат */
export const REFUND_DEAL_CATEGORY = BitrixDealCategory.REFUND_REQUESTS;
const REFUND_REQUEST_SUBMITTED_STATUS_ID = 2;

/**
 * Маппинг стадий воронки 30 → ID статуса RefundRequestStatusEntity
 * Ключ: STAGE_ID из Битрикс, значение: id из таблицы refund_request_status
 *
 * Черновик (`statusId = 1`) намеренно не мапится на Bitrix:
 * сделка и чат появляются только после submit, поэтому стартовая Bitrix-стадия
 * должна соответствовать уже отправленной заявке (`statusId = 2`).
 */
export const REFUND_DEAL_STAGE_TO_STATUS: Record<string, number> = {
	'C30:NEW': REFUND_REQUEST_SUBMITTED_STATUS_ID,
	'C30:PREPARATION': REFUND_REQUEST_SUBMITTED_STATUS_ID,
	'C30:PREPAYMENT_INVOICE': 3,
	'C30:EXECUTING': 4,
	'C30:WON': 5,
	'C30:LOSE': 6,
};

/**
 * Обратный маппинг: статус заявки → стадия сделки.
 * Для submit используем стартовую стадию `C30:NEW`; draft в Bitrix не существует.
 */
export const REFUND_STATUS_TO_DEAL_STAGE: Record<number, string> = {
	[REFUND_REQUEST_SUBMITTED_STATUS_ID]: 'C30:NEW',
	3: 'C30:PREPAYMENT_INVOICE',
	4: 'C30:EXECUTING',
	5: 'C30:WON',
	6: 'C30:LOSE',
};
