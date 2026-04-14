import { HALF_WORKDAY_SLOTS, HOURS_PER_DAY } from './sto-posts-gantt.constants';
import { createStage } from './sto-posts-gantt.logic';
import type { DayInfo, Job, PostDef } from './sto-posts-gantt.types';

const PIPELINE_EARLY_COLUMNS = new Set<string>([
	'repair-request',
	'warehouse-in',
	'delivery-to-repair',
]);

const DEMO_POST_ID = 'post-1';
const DIAGNOSTIC_DURATION = 4;
const REPAIR_DURATION = 8;

/**
 * Демо-раскладка слотов на постах. В продукте это не «вывод из Kanban», а **план загрузки КПП**:
 * разбор (дефектовка) и при необходимости ремонт/сборка могут быть зарезервированы уже при приёме,
 * пока сделка в ранних стадиях воронки (склад, доставка и т.д.).
 *
 * Kanban в UI отражает **актуальную стадию сделки**; сетка — **что занято на постах и когда**.
 * Сочетания «ранняя колонка + уже есть слот ремонта» и «только разбор без ремонта» нормальны.
 *
 * Правила этого файла (якорь — `STO_DEMO_ANCHOR_DATE`, слот «после прошлого» =
 * `pastBusinessDaysBeforeAnchor * HOURS_PER_DAY`):
 *
 * - Первые три колонки: дефектовка **запланирована** с якоря вперёд на посту 1; у части заявок
 *   сразу **резерв ремонта** после разбора (без `repairApprovalExpiresAt` — таймер только после разбора).
 * - «Согласование»: разбор **сделан** до якоря.
 * - «В ремонте»: разбор **сделан** до якоря; ремонт **подтверждён** после цепочки ранних работ.
 *
 * Прочие стадии воронки на сетке не заполняются — упор на логистику/исход (при необходимости отдельно).
 */
export function applyStoBitrixDemoSchedule(
	jobs: Job[],
	ctx: { days: readonly DayInfo[]; posts: readonly PostDef[] },
	pastBusinessDaysBeforeAnchor: number,
): void {
	void ctx.posts;
	const anchorSlot = pastBusinessDaysBeforeAnchor * HOURS_PER_DAY;
	const totalSlots = ctx.days.length * HOURS_PER_DAY;

	const byId = (a: Job, b: Job) => a.id.localeCompare(b.id);

	const earlyPipeline = jobs.filter(j => PIPELINE_EARLY_COLUMNS.has(j.repairKanbanColumnId)).sort(byId);
	const approvals = jobs.filter(j => j.repairKanbanColumnId === 'approval').sort(byId);
	const inRepair = jobs.filter(j => j.repairKanbanColumnId === 'repair').sort(byId);

	let preAnchorSlot = 0;

	for (const job of approvals) {
		if (preAnchorSlot + DIAGNOSTIC_DURATION > anchorSlot) {
			break;
		}
		job.stageDiagnostic = createStage(
			'diagnostic',
			'done',
			DEMO_POST_ID,
			preAnchorSlot,
			DIAGNOSTIC_DURATION,
		);
		job.diagnosticDone = true;
		preAnchorSlot += DIAGNOSTIC_DURATION;
	}

	for (const job of inRepair) {
		if (preAnchorSlot + DIAGNOSTIC_DURATION > anchorSlot) {
			break;
		}
		job.stageDiagnostic = createStage(
			'diagnostic',
			'done',
			DEMO_POST_ID,
			preAnchorSlot,
			DIAGNOSTIC_DURATION,
		);
		job.diagnosticDone = true;
		preAnchorSlot += DIAGNOSTIC_DURATION;
	}

	let forwardSlot = anchorSlot;
	for (let i = 0; i < earlyPipeline.length; i++) {
		const job = earlyPipeline[i]!;
		if (forwardSlot + DIAGNOSTIC_DURATION > totalSlots) {
			break;
		}
		job.stageDiagnostic = createStage(
			'diagnostic',
			'planned',
			DEMO_POST_ID,
			forwardSlot,
			DIAGNOSTIC_DURATION,
		);
		job.diagnosticDone = false;
		const afterDiagnostic = forwardSlot + DIAGNOSTIC_DURATION;
		/** Часть ранних заявок: резерв ремонта с зазором полдня после дефектовки (как без «согласован»). */
		const reserveRepairWhileEarly = i % 2 === 1;
		if (reserveRepairWhileEarly) {
			const repairStart = afterDiagnostic + HALF_WORKDAY_SLOTS;
			if (repairStart + REPAIR_DURATION <= totalSlots) {
				job.stageRepair = createStage('repair', 'reserved', DEMO_POST_ID, repairStart, REPAIR_DURATION);
				job.repairReservedAt = Date.now();
				job.repairApprovalExpiresAt = null;
				forwardSlot = repairStart + REPAIR_DURATION;
				continue;
			}
		}
		forwardSlot = afterDiagnostic;
	}

	let repairSlot = forwardSlot;
	for (const job of inRepair) {
		if (repairSlot + REPAIR_DURATION > totalSlots) {
			break;
		}
		job.stageRepair = createStage('repair', 'confirmed', DEMO_POST_ID, repairSlot, REPAIR_DURATION);
		job.repairApprovalExpiresAt = null;
		job.repairConfirmedAt = Date.now();
		repairSlot += REPAIR_DURATION;
	}
}
