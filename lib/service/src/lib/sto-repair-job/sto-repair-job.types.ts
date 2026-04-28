export type StoRepairKanbanColumnId =
	| 'repair-request'
	| 'warehouse-in'
	| 'delivery-to-repair'
	| 'approval'
	| 'repair'
	| 'warehouse-return'
	| 'delivered-to-client'
	| 'reclamation'
	| 'repair-refusal';

export type StoRepairStageKind = 'diagnostic' | 'repair';

export type StoRepairStageStatus = 'planned' | 'done' | 'reserved' | 'confirmed';

export interface SaveStoRepairStageType {
	status: StoRepairStageStatus;
	postId: string;
	startSlot: number;
	duration: number;
}

export interface SaveStoRepairJobType {
	id: string;
	name: string;
	car: string;
	colorId: string;
	createdByUserId?: number | null;
	plannedPickupAt?: Date | null;
	nameplate?: string | null;
	warehouseReceivedAt?: Date | null;
	warehouseDriverName?: string | null;
	repairDispatchedAt?: Date | null;
	repairDriverName?: string | null;
	returnedToWarehouseAt?: Date | null;
	returnDriverName?: string | null;
	repairKanbanColumnId: StoRepairKanbanColumnId;
	arrivalToStoAt: Date | null;
	diagnosticDone: boolean;
	needsReplan: boolean;
	repairApprovalExpiresAt: Date | null;
	repairConfirmedAt?: Date | null;
	repairReservedAt?: Date | null;
	stageDiagnostic: SaveStoRepairStageType | null;
	stageRepair: SaveStoRepairStageType | null;
}
