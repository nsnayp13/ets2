import { COLORS } from './sto-posts-gantt.constants';
import type { Job } from './sto-posts-gantt.types';
import { mapBitrixStageIdToKanbanColumn } from './sto-bitrix-stage-to-kanban.mapper';

/** Минимальные поля сделки из выгрузки scripts/bitrix24-export-deals-category.js */
export interface BitrixDealSnapshotRow {
	ID: string;
	TITLE?: string | null;
	STAGE_ID: string;
	CLOSED?: string;
	[x: string]: unknown;
}

export interface BitrixDealsSnapshotPayload {
	deals: BitrixDealSnapshotRow[];
}

/**
 * Превращает сделки из снимка CRM в заявки демо: Kanban по мапперу стадий.
 * Слоты диаграммы задаёт отдельно `applyStoBitrixDemoSchedule`.
 */
export function createJobsFromBitrixDealsSnapshot(payload: BitrixDealsSnapshotPayload): Job[] {
	const colorIds = COLORS.map(c => c.id);
	const fallbackColorId = colorIds[0];
	return payload.deals.map((deal, index) => ({
		id: `bx-deal-${deal.ID}`,
		name: (deal.TITLE && String(deal.TITLE).trim()) || `Сделка ${deal.ID}`,
		car: '',
		colorId: colorIds[index % colorIds.length] ?? fallbackColorId,
		repairKanbanColumnId: mapBitrixStageIdToKanbanColumn(deal.STAGE_ID),
		arrivalToStoAt: null,
		stageDiagnostic: null,
		stageRepair: null,
		diagnosticDone: false,
		needsReplan: false,
		repairApprovalExpiresAt: null,
	}));
}
