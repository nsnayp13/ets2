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
	plannedPickupAt?: number | null;
	nameplate?: string | null;
	warehouseReceivedAt?: number | null;
	warehouseDriverName?: string | null;
	repairDispatchedAt?: number | null;
	repairDriverName?: string | null;
	returnedToWarehouseAt?: number | null;
	returnDriverName?: string | null;
	repairKanbanColumnId: RepairKanbanColumnId;
	arrivalToStoAt: number | null;
	stageDiagnostic: Stage | null;
	stageRepair: Stage | null;
	diagnosticDone: boolean;
	needsReplan: boolean;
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
	dateKey: string;
}

export interface GanttModel {
	posts: PostDef[];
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
