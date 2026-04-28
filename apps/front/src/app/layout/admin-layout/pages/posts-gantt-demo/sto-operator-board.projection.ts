import {
	formatDateTimeLabel,
	formatWindow,
	getReservationCountdown,
	getSlotStartDate,
	localDateKey,
} from './sto-posts-gantt.logic';
import type { GanttModel, Job, Stage } from './sto-posts-gantt.types';

export type OperatorBoardColumnId =
	| 'planned'
	| 'warehouse'
	| 'sto'
	| 'diagnosed'
	| 'repaired'
	| 'refusal'
	| 'return-warehouse'
	| 'delivered';

export type OperatorActionId =
	| 'mark-warehouse-in'
	| 'mark-delivered-to-repair'
	| 'confirm-diagnostic-complete'
	| 'extend-diagnostic'
	| 'confirm-repair-plan'
	| 'release-repair-reservation'
	| 'confirm-repair-complete'
	| 'extend-repair'
	| 'schedule-repair'
	| 'replan-repair'
	| 'cancel-repair'
	| 'mark-warehouse-return'
	| 'mark-delivered-to-client'
	| 'delete-job';

export interface OperatorActionDef {
	id: OperatorActionId;
	label: string;
	variant?: 'danger';
}

export interface OperatorBadge {
	label: string;
	tone: '' | 'warn' | 'danger' | 'success';
}

export interface OperatorTaskItem {
	id: string;
	jobId: string;
	title: string;
	description: string;
	tone: '' | 'warn' | 'danger';
	overdue: boolean;
	actions: OperatorActionDef[];
}

export interface OperatorCard {
	jobId: string;
	title: string;
	subtitle: string | null;
	boardColumnId: OperatorBoardColumnId;
	sortPriority: number;
	sortTimestamp: number | null;
	stateLabel: string;
	stateTone: '' | 'warn' | 'danger' | 'success';
	stateHint: string | null;
	summaryLines: string[];
	badges: OperatorBadge[];
	actions: OperatorActionDef[];
	tasks: OperatorTaskItem[];
}

export interface OperatorBoardColumn {
	id: OperatorBoardColumnId;
	title: string;
	accent: string;
	cards: OperatorCard[];
}

export interface OperatorBoardProjection {
	columns: OperatorBoardColumn[];
	inboxItems: OperatorTaskItem[];
	attentionCount: number;
	overdueCount: number;
}

const OPERATOR_BOARD_COLUMNS: readonly Omit<OperatorBoardColumn, 'cards'>[] = [
	{ id: 'planned', title: 'Запись и план', accent: '#5b6b7a' },
	{ id: 'warehouse', title: 'Доставлен на склад', accent: '#0d9488' },
	{ id: 'sto', title: 'Доставлен в Ремонт', accent: '#2563eb' },
	{ id: 'diagnosed', title: 'Согласование', accent: '#0f766e' },
	{ id: 'repaired', title: 'Отремонтирован', accent: '#059669' },
	{ id: 'refusal', title: 'Отказ от ремонта', accent: '#b45309' },
	{ id: 'return-warehouse', title: 'Доставлен на склад выдачи', accent: '#64748b' },
	{ id: 'delivered', title: 'Доставлен клиенту', accent: '#65a30d' },
] as const;

function stageEndDate(stage: Stage, model: GanttModel): Date | null {
	return getSlotStartDate(stage.startSlot + stage.duration, model);
}

function isStagePastEnd(stage: Stage, model: GanttModel, now: Date): boolean {
	if (stage.status === 'done' || stage.status === 'reserved') {
		return false;
	}
	const end = stageEndDate(stage, model);
	return end != null && now.getTime() >= end.getTime();
}

function stageStartDayKey(stage: Stage, model: GanttModel): string | null {
	const start = getSlotStartDate(stage.startSlot, model);
	return start ? localDateKey(start) : null;
}

function isStageAvailableForClosing(stage: Stage, model: GanttModel, now: Date): boolean {
	const stageDayKey = stageStartDayKey(stage, model);
	if (!stageDayKey) {
		return false;
	}
	return stageDayKey <= localDateKey(now);
}

function uniqueActions(actions: OperatorActionDef[]): OperatorActionDef[] {
	const seen = new Set<OperatorActionId>();
	return actions.filter((action: OperatorActionDef) => {
		if (seen.has(action.id)) {
			return false;
		}
		seen.add(action.id);
		return true;
	});
}

function buildSummaryLines(job: Job, model: GanttModel): string[] {
	const lines: string[] = [];
	if (job.arrivalToStoAt != null) {
		lines.push(`Ожидаем на СТО: ${formatDateTimeLabel(job.arrivalToStoAt)}`);
	}
	if (job.stageDiagnostic) {
		lines.push(`Дефектовка: ${formatWindow(job.stageDiagnostic, model)}`);
	}
	if (job.stageRepair) {
		const prefix = job.stageRepair.status === 'reserved' ? 'Резерв ремонта' : 'Ремонт';
		lines.push(`${prefix}: ${formatWindow(job.stageRepair, model)}`);
	}
	if (!job.stageDiagnostic && !job.stageRepair) {
		lines.push('Окна на диаграмме пока не назначены');
	}
	return lines;
}

function stageStartTimestamp(stage: Stage | null | undefined, model: GanttModel): number | null {
	const start = stage ? getSlotStartDate(stage.startSlot, model) : null;
	return start ? start.getTime() : null;
}

function stageEndTimestamp(stage: Stage | null | undefined, model: GanttModel): number | null {
	const end = stage ? stageEndDate(stage, model) : null;
	return end ? end.getTime() : null;
}

function firstTimestamp(...values: Array<number | null | undefined>): number | null {
	for (const value of values) {
		if (value != null) {
			return value;
		}
	}
	return null;
}

function isApprovalPending(job: Job): boolean {
	return (
		job.repairKanbanColumnId === 'approval' ||
		(job.stageRepair?.status === 'reserved' && job.repairConfirmedAt == null) ||
		job.repairApprovalExpiresAt != null
	);
}

function getCardSortInfo(
	job: Job,
	boardColumnId: OperatorBoardColumnId,
	model: GanttModel,
): { priority: number; timestamp: number | null } {
	const diagnosticStart = stageStartTimestamp(job.stageDiagnostic, model);
	const diagnosticEnd = stageEndTimestamp(job.stageDiagnostic, model);
	const repairStart = stageStartTimestamp(job.stageRepair, model);
	const repairEnd = stageEndTimestamp(job.stageRepair, model);

	if (boardColumnId === 'diagnosed') {
		return {
			priority: isApprovalPending(job) ? 0 : 1,
			timestamp: firstTimestamp(
				job.repairApprovalExpiresAt,
				repairStart,
				diagnosticEnd,
				diagnosticStart,
			),
		};
	}

	if (boardColumnId === 'planned' || boardColumnId === 'warehouse' || boardColumnId === 'sto') {
		return {
			priority: 0,
			timestamp: firstTimestamp(diagnosticStart, diagnosticEnd, repairStart),
		};
	}

	if (boardColumnId === 'repaired') {
		return {
			priority: 0,
			timestamp: firstTimestamp(repairEnd, repairStart, diagnosticEnd),
		};
	}

	if (boardColumnId === 'refusal') {
		return {
			priority: 0,
			timestamp: firstTimestamp(job.repairApprovalExpiresAt, diagnosticEnd, diagnosticStart),
		};
	}

	if (boardColumnId === 'return-warehouse' || boardColumnId === 'delivered') {
		return {
			priority: 0,
			timestamp: firstTimestamp(repairEnd, repairStart, diagnosticEnd, diagnosticStart),
		};
	}

	return {
		priority: 0,
		timestamp: firstTimestamp(diagnosticStart, repairStart, diagnosticEnd, repairEnd),
	};
}

function buildStateInfo(
	job: Job,
	model: GanttModel,
	now: Date,
): {
	label: string;
	tone: '' | 'warn' | 'danger' | 'success';
	hint: string | null;
} {
	const reservation = getReservationCountdown(job, now.getTime());

	if (job.repairKanbanColumnId === 'delivered-to-client') {
		return {
			label: 'Доставлен клиенту',
			tone: 'success',
			hint: 'Заявка завершена.',
		};
	}

	if (job.repairKanbanColumnId === 'warehouse-return') {
		return {
			label: 'КПП доставлена на склад выдачи',
			tone: '',
			hint: 'Следующий шаг: доставить КПП клиенту.',
		};
	}

	if (job.repairKanbanColumnId === 'repair-refusal') {
		return {
			label: 'Отказ от ремонта',
			tone: 'warn',
			hint: 'Ремонт не согласован. Можно вернуть КПП клиенту или отвезти на склад выдачи.',
		};
	}

	if (job.repairKanbanColumnId === 'reclamation') {
		return {
			label: 'Рекламация',
			tone: 'danger',
			hint: 'Заявка вернулась как проблемная.',
		};
	}

	if (job.needsReplan) {
		return {
			label: 'Нужно новое окно ремонта',
			tone: 'danger',
			hint: 'Резерв снят или истек. Нужно заново поставить ремонт в график.',
		};
	}

	if (job.repairKanbanColumnId === 'repair') {
		if (job.stageRepair?.status === 'done') {
			return {
				label: 'Ремонт завершен',
				tone: 'success',
				hint: 'Следующий шаг: доставить КПП на склад выдачи или сразу клиенту.',
			};
		}
		if (
			job.stageRepair?.status === 'confirmed' &&
			isStagePastEnd(job.stageRepair, model, now)
		) {
			return {
				label: 'Ремонт ждет подтверждения',
				tone: 'danger',
				hint: 'Плановое время ремонта уже вышло.',
			};
		}
		return {
			label: 'Ремонт согласован',
			tone: '',
			hint:
				job.stageRepair != null && isStageAvailableForClosing(job.stageRepair, model, now)
					? 'Ремонт стоит на текущий день. Когда работы завершены, его можно подтвердить.'
					: 'Ремонт подтвержден и стоит в рабочем плане.',
		};
	}

	if (job.repairKanbanColumnId === 'approval') {
		return {
			label: 'Ожидается согласование клиента',
			tone: reservation?.tone ?? 'warn',
			hint:
				reservation != null
					? `Резерв ремонта удерживается: ${reservation.label}.`
					: 'Нужно решение клиента по ремонту.',
		};
	}

	if (job.repairKanbanColumnId === 'delivery-to-repair') {
		if (job.stageDiagnostic?.status === 'done') {
			return {
				label: 'КПП дефектована',
				tone: 'success',
				hint: 'Дальше заявка ждёт согласование ремонта или отказ клиента.',
			};
		}
		if (job.stageDiagnostic && isStagePastEnd(job.stageDiagnostic, model, now)) {
			return {
				label: 'Дефектовка ждет подтверждения',
				tone: 'danger',
				hint: 'Плановое время дефектовки уже вышло.',
			};
		}
		return {
			label: 'КПП доставлена на СТО',
			tone: '',
			hint:
				job.stageDiagnostic != null &&
				isStageAvailableForClosing(job.stageDiagnostic, model, now)
					? 'Дефектовка стоит на текущий день. После завершения оператор подтверждает факт.'
					: 'Коробка доставлена на СТО и ожидает дефектовки.',
		};
	}

	if (job.repairKanbanColumnId === 'warehouse-in') {
		return {
			label: 'КПП на перевалочном складе',
			tone: '',
			hint: 'Следующий шаг: доставить коробку со склада на СТО.',
		};
	}

	return {
		label: 'Запись оформлена',
		tone: '',
		hint: 'КПП можно принять на перевалочный склад или сразу доставить на СТО.',
	};
}

function buildBadges(job: Job, model: GanttModel, now: Date): OperatorBadge[] {
	const badges: OperatorBadge[] = [];
	const reservation = getReservationCountdown(job, now.getTime());

	if (job.stageDiagnostic && isStagePastEnd(job.stageDiagnostic, model, now)) {
		badges.push({ label: 'Дефектовка ждёт подтверждения', tone: 'danger' });
	}

	if (job.stageRepair?.status === 'confirmed' && isStagePastEnd(job.stageRepair, model, now)) {
		badges.push({ label: 'Ремонт ждёт подтверждения', tone: 'danger' });
	}

	if (job.needsReplan) {
		badges.push({ label: 'Нужно перепланировать', tone: 'danger' });
	}

	if (reservation) {
		badges.push({
			label: reservation.label,
			tone: reservation.tone,
		});
	}

	if (job.stageRepair?.status === 'reserved') {
		badges.push({ label: 'Ремонт в резерве', tone: 'warn' });
	}

	if (job.stageRepair?.status === 'confirmed') {
		badges.push({ label: 'Ремонт подтвержден', tone: 'success' });
	}

	if (job.stageRepair?.status === 'done') {
		badges.push({ label: 'Ремонт выполнен', tone: 'success' });
	}

	return badges;
}

function buildTaskItems(job: Job, model: GanttModel, now: Date): OperatorTaskItem[] {
	const items: OperatorTaskItem[] = [];

	if (
		job.repairKanbanColumnId === 'delivery-to-repair' &&
		job.stageDiagnostic?.status === 'planned' &&
		isStageAvailableForClosing(job.stageDiagnostic, model, now)
	) {
		const diagnosticOverdue = isStagePastEnd(job.stageDiagnostic, model, now);
		items.push({
			id: `${job.id}-confirm-diagnostic`,
			jobId: job.id,
			title: diagnosticOverdue ? 'Подтвердить дефектовку' : 'Можно закрыть дефектовку',
			description: diagnosticOverdue
				? `Плановое время дефектовки уже вышло (${formatWindow(job.stageDiagnostic, model)}).`
				: `Дефектовка стоит на текущий день (${formatWindow(job.stageDiagnostic, model)}). Если разбор завершен, его можно закрыть.`,
			tone: diagnosticOverdue ? 'danger' : '',
			overdue: diagnosticOverdue,
			actions: [
				{ id: 'confirm-diagnostic-complete', label: 'Дефектовано' },
				{ id: 'extend-diagnostic', label: 'Продлить на 1 час' },
			],
		});
	}

	if (
		job.repairKanbanColumnId === 'repair' &&
		job.stageRepair?.status === 'confirmed' &&
		isStageAvailableForClosing(job.stageRepair, model, now)
	) {
		const repairOverdue = isStagePastEnd(job.stageRepair, model, now);
		items.push({
			id: `${job.id}-confirm-repair`,
			jobId: job.id,
			title: repairOverdue ? 'Подтвердить ремонт' : 'Можно закрыть ремонт',
			description: repairOverdue
				? `Плановое время ремонта уже вышло (${formatWindow(job.stageRepair, model)}).`
				: `Ремонт стоит на текущий день (${formatWindow(job.stageRepair, model)}). Если работы завершены, его можно закрыть.`,
			tone: repairOverdue ? 'danger' : '',
			overdue: repairOverdue,
			actions: [
				{ id: 'confirm-repair-complete', label: 'Отремонтировано' },
				{ id: 'extend-repair', label: 'Продлить на 1 час' },
			],
		});
	}

	if (
		!job.stageRepair &&
		job.stageDiagnostic?.status === 'done' &&
		job.repairKanbanColumnId !== 'repair-refusal' &&
		job.repairKanbanColumnId !== 'warehouse-return' &&
		job.repairKanbanColumnId !== 'delivered-to-client'
	) {
		items.push({
			id: `${job.id}-schedule-repair`,
			jobId: job.id,
			title: job.needsReplan
				? 'Нужно заново поставить ремонт'
				: 'Нужно поставить ремонт в график',
			description: job.needsReplan
				? 'Резерв снят или срок согласования истек. Теперь нужно поставить точное время ремонта.'
				: 'Слот ремонта сейчас не назначен. Выберите свободное окно и поставьте ремонт в план.',
			tone: 'danger',
			overdue: true,
			actions: [
				{ id: 'schedule-repair', label: 'Запланировать время ремонта' },
				{ id: 'cancel-repair', label: 'Клиент отказался', variant: 'danger' },
			],
		});
	}

	const reservation = getReservationCountdown(job, now.getTime());
	if (
		job.stageRepair?.status === 'reserved' &&
		(reservation || job.repairKanbanColumnId === 'approval')
	) {
		const approvalTone = reservation?.tone ?? '';
		items.push({
			id: `${job.id}-approval-window`,
			jobId: job.id,
			title:
				approvalTone === 'danger' || approvalTone === 'warn'
					? 'Истекает согласование'
					: 'Ожидается согласование клиента',
			description: reservation
				? `Клиенту нужно подтвердить ремонт: ${reservation.label}.`
				: 'Оператор ждёт решение клиента по ремонту.',
			tone: approvalTone,
			overdue: approvalTone === 'danger',
			actions: [
				{ id: 'confirm-repair-plan', label: 'Клиент согласовал' },
				{ id: 'release-repair-reservation', label: 'Снять резерв' },
				{ id: 'cancel-repair', label: 'Клиент отказался', variant: 'danger' },
			],
		});
	}

	if (job.stageRepair?.status === 'done' && job.repairKanbanColumnId === 'repair') {
		items.push({
			id: `${job.id}-warehouse-return`,
			jobId: job.id,
			title: 'Выберите следующий факт',
			description:
				'Ремонт завершен. Можно сразу доставить КПП клиенту или сначала отвезти на склад выдачи.',
			tone: 'warn',
			overdue: false,
			actions: [
				{ id: 'mark-warehouse-return', label: 'Доставлено на склад выдачи' },
				{ id: 'mark-delivered-to-client', label: 'Доставлено клиенту' },
			],
		});
	}

	return items;
}

function buildWorkflowActions(job: Job): OperatorActionDef[] {
	const actions: OperatorActionDef[] = [];

	if (job.repairKanbanColumnId === 'repair-request') {
		actions.push({ id: 'mark-warehouse-in', label: 'Доставлено на склад' });
		actions.push({ id: 'mark-delivered-to-repair', label: 'Доставлено на СТО' });
	}

	if (job.repairKanbanColumnId === 'warehouse-in') {
		actions.push({ id: 'mark-delivered-to-repair', label: 'Доставлено на СТО' });
	}

	if (job.repairKanbanColumnId === 'warehouse-return') {
		actions.push({ id: 'mark-delivered-to-client', label: 'Доставлено клиенту' });
	}

	if (job.repairKanbanColumnId === 'repair-refusal') {
		actions.push({ id: 'mark-warehouse-return', label: 'Доставлено на склад выдачи' });
		actions.push({ id: 'mark-delivered-to-client', label: 'Доставлено клиенту' });
	}

	actions.push({ id: 'delete-job', label: 'Удалить заявку', variant: 'danger' });
	return actions;
}

function getBoardColumnId(
	job: Job,
	_tasks: OperatorTaskItem[],
	_model: GanttModel,
	_now: Date,
): OperatorBoardColumnId {
	if (job.repairKanbanColumnId === 'repair-request') {
		return 'planned';
	}

	if (job.repairKanbanColumnId === 'warehouse-in') {
		return 'warehouse';
	}

	if (job.repairKanbanColumnId === 'delivery-to-repair') {
		return 'sto';
	}

	if (job.repairKanbanColumnId === 'warehouse-return') {
		return 'return-warehouse';
	}

	if (job.repairKanbanColumnId === 'delivered-to-client') {
		return 'delivered';
	}

	if (job.repairKanbanColumnId === 'repair-refusal') {
		return 'refusal';
	}

	if (job.stageRepair?.status === 'done') {
		return 'repaired';
	}

	if (job.stageDiagnostic?.status === 'done') {
		return 'diagnosed';
	}

	if (job.repairKanbanColumnId === 'reclamation') {
		return 'refusal';
	}

	return 'planned';
}

function buildOperatorCard(job: Job, model: GanttModel, now: Date): OperatorCard {
	const tasks = buildTaskItems(job, model, now);
	const workflowActions = buildWorkflowActions(job);
	const boardColumnId = getBoardColumnId(job, tasks, model, now);
	const state = buildStateInfo(job, model, now);
	const sortInfo = getCardSortInfo(job, boardColumnId, model);
	const actions = uniqueActions([
		...tasks.flatMap((task: OperatorTaskItem) => task.actions),
		...workflowActions,
	]);

	return {
		jobId: job.id,
		title: job.name,
		subtitle: job.car.trim() ? job.car : null,
		boardColumnId,
		sortPriority: sortInfo.priority,
		sortTimestamp: sortInfo.timestamp,
		stateLabel: state.label,
		stateTone: state.tone,
		stateHint: state.hint,
		summaryLines: buildSummaryLines(job, model),
		badges: buildBadges(job, model, now),
		actions,
		tasks,
	};
}

export function buildOperatorBoardProjection(
	model: GanttModel,
	now: Date,
): OperatorBoardProjection {
	const cards = model.jobs.map((job: Job) => buildOperatorCard(job, model, now));
	const inboxItems = cards
		.flatMap((card: OperatorCard) => card.tasks)
		.filter((task: OperatorTaskItem) => task.tone !== '' || task.overdue)
		.sort((left: OperatorTaskItem, right: OperatorTaskItem) => {
			if (left.overdue !== right.overdue) {
				return left.overdue ? -1 : 1;
			}
			return left.title.localeCompare(right.title, 'ru');
		});

	const columns = OPERATOR_BOARD_COLUMNS.map(
		(column): OperatorBoardColumn => ({
			...column,
			cards: cards
				.filter((card: OperatorCard) => card.boardColumnId === column.id)
				.sort((left: OperatorCard, right: OperatorCard) => {
					if (left.sortPriority !== right.sortPriority) {
						return left.sortPriority - right.sortPriority;
					}
					if (left.sortTimestamp == null && right.sortTimestamp != null) {
						return 1;
					}
					if (left.sortTimestamp != null && right.sortTimestamp == null) {
						return -1;
					}
					if (
						left.sortTimestamp != null &&
						right.sortTimestamp != null &&
						left.sortTimestamp !== right.sortTimestamp
					) {
						return left.sortTimestamp - right.sortTimestamp;
					}
					return left.title.localeCompare(right.title, 'ru');
				}),
		}),
	);

	return {
		columns,
		inboxItems,
		attentionCount: inboxItems.length,
		overdueCount: inboxItems.filter((item: OperatorTaskItem) => item.overdue).length,
	};
}
