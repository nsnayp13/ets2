/** Этапы ремонтного Kanban (UI; порядок = порядок колонок). */
/** Порядок колонок совпадает с лентой стадий CRM (кат. 22), затем ветки LOSE/APOLOGY из той же воронки. */
export type RepairKanbanColumnId =
	| 'repair-request'
	| 'warehouse-in'
	| 'delivery-to-repair'
	| 'approval'
	| 'repair'
	| 'warehouse-return'
	| 'delivered-to-client'
	| 'reclamation'
	| 'repair-refusal';

export type StageKind = 'diagnostic' | 'repair';

export type StageStatus = 'planned' | 'done' | 'reserved' | 'confirmed';

export interface Stage {
	kind: StageKind;
	status: StageStatus;
	postId: string;
	startSlot: number;
	duration: number;
}

export interface Job {
	id: string;
	name: string;
	car: string;
	colorId: string;
	/** Колонка Kanban под блоком заявок (демо/UI). */
	repairKanbanColumnId: RepairKanbanColumnId;
	/** Самый ранний момент, когда КПП может физически приехать на СТО. */
	arrivalToStoAt: number | null;
	stageDiagnostic: Stage | null;
	stageRepair: Stage | null;
	diagnosticDone: boolean;
	needsReplan: boolean;
	/** Срок согласования ремонта; задаётся только после завершённой дефектовки (слот «в резерве» может быть раньше без таймера). */
	repairApprovalExpiresAt: number | null;
	repairConfirmedAt?: number;
	repairReservedAt?: number;
}

export interface PostDef {
	id: string;
	name: string;
}

export interface DayInfo {
	longLabel: string;
	shortDateLabel: string;
	dayLabel: string;
	/** Локальная дата колонки YYYY-MM-DD (для «сегодня» и линии времени). */
	dateKey: string;
}

export interface GanttModel {
	posts: readonly PostDef[];
	days: readonly DayInfo[];
	jobs: Job[];
	allowCrossPostRepair: boolean;
}

export interface StageEntry {
	job: Job;
	stage: Stage;
	stageKey: 'stageDiagnostic' | 'stageRepair';
}

export type JobStatusCode =
	| 'new'
	| 'diagnostic-planned'
	| 'diagnostic-done'
	| 'repair-reserved'
	| 'repair-confirmed'
	| 'repair-done'
	| 'needs-replan';

export interface JobStatusInfo {
	code: JobStatusCode;
	label: string;
	tone: '' | 'warn' | 'danger';
}

export interface Placement {
	postId: string;
	startSlot: number;
	actualDuration: number;
}

export interface StageInteractionPreview {
	postId: string;
	startSlot: number;
	duration: number;
	valid: boolean;
}

export interface StageInteractionOriginal {
	postId: string;
	startSlot: number;
	duration: number;
}
