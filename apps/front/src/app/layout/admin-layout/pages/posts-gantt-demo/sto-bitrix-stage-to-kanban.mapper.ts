import type { RepairKanbanColumnId } from './sto-posts-gantt.types';

/**
 * Соответствие стадий воронки Bitrix24 (кат. 22) и колонок Kanban.
 * Суффикс в `STAGE_ID` после `C22:` совпадает с `data-id` в HTML ленты стадий карточки сделки.
 *
 * Важно: `WON` в вёрстке Bitrix часто подписан «Завершить сделку», в списках воронки у вас
 * отображается как «Доставлен клиенту» — это не `FINAL_INVOICE` («Возвращена на склад»).
 */
const BITRIX_STAGE_SUFFIX_TO_KANBAN: Readonly<Record<string, RepairKanbanColumnId>> = {
	NEW: 'repair-request',
	PREPARATION: 'warehouse-in',
	/** В API усечённое имя PREPAYMENT_INVOIC; в UI — «Доставлена/Доставлено в ремонт» */
	PREPAYMENT_INVOIC: 'delivery-to-repair',
	PREPAYMENT_INVOICE: 'delivery-to-repair',
	EXECUTING: 'approval',
	UC_OMKUZK: 'repair',
	FINAL_INVOICE: 'warehouse-return',
	WON: 'delivered-to-client',
	LOSE: 'reclamation',
	APOLOGY: 'repair-refusal',
};

/** Колонка для неизвестного кода стадии (новая пользовательская стадия и т.д.). */
const FALLBACK_COLUMN: RepairKanbanColumnId = 'approval';

function stageSuffix(stageId: string): string {
	const s = (stageId || '').trim();
	const idx = s.lastIndexOf(':');
	return idx === -1 ? s : s.slice(idx + 1);
}

export function mapBitrixStageIdToKanbanColumn(stageId: string): RepairKanbanColumnId {
	const suffix = stageSuffix(stageId);
	const mapped = BITRIX_STAGE_SUFFIX_TO_KANBAN[suffix];
	if (mapped) {
		return mapped;
	}
	if (suffix.startsWith('UC_')) {
		return 'repair';
	}
	return FALLBACK_COLUMN;
}
