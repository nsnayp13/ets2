import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { Job, PostDef, Stage } from './sto-posts-gantt.types';
import {
	DELETE_STO_REPAIR_JOB,
	GET_STO_REPAIR_BOARD,
	SAVE_STO_REPAIR_JOBS,
} from './sto-repair-board.graphql';

interface StoRepairBoardDto {
	allowCrossPostRepair: boolean;
	posts: StoPostDto[];
	jobs: StoRepairJobDto[];
}

interface StoPostDto {
	id: number;
	code: string;
	name: string;
	responsibleName: string;
	sortOrder: number;
	isActive: boolean;
}

interface StoRepairStageDto {
	status: Stage['status'];
	postId: string;
	startSlot: number;
	duration: number;
}

interface StoRepairJobDto {
	id: string;
	name: string;
	car: string;
	plannedPickupAt?: string | null;
	nameplate?: string | null;
	warehouseReceivedAt?: string | null;
	warehouseDriverName?: string | null;
	repairDispatchedAt?: string | null;
	repairDriverName?: string | null;
	returnedToWarehouseAt?: string | null;
	returnDriverName?: string | null;
	colorId: string;
	repairKanbanColumnId: Job['repairKanbanColumnId'];
	arrivalToStoAt: string | null;
	diagnosticDone: boolean;
	needsReplan: boolean;
	repairApprovalExpiresAt: string | null;
	repairConfirmedAt?: string | null;
	repairReservedAt?: string | null;
	stageDiagnostic: StoRepairStageDto | null;
	stageRepair: StoRepairStageDto | null;
}

interface StoRepairJobSaveDto {
	id: string;
	name: string;
	car: string;
	plannedPickupAt: Date | null;
	nameplate: string | null;
	warehouseReceivedAt: Date | null;
	warehouseDriverName: string | null;
	repairDispatchedAt: Date | null;
	repairDriverName: string | null;
	returnedToWarehouseAt: Date | null;
	returnDriverName: string | null;
	colorId: string;
	repairKanbanColumnId: Job['repairKanbanColumnId'];
	arrivalToStoAt: Date | null;
	diagnosticDone: boolean;
	needsReplan: boolean;
	repairApprovalExpiresAt: Date | null;
	repairConfirmedAt: Date | null;
	repairReservedAt: Date | null;
	stageDiagnostic: StoRepairStageDto | null;
	stageRepair: StoRepairStageDto | null;
}

@Injectable({ providedIn: 'root' })
export class StoRepairBoardService {
	private readonly apollo = inject(Apollo);

	async loadBoard(): Promise<{ allowCrossPostRepair: boolean; posts: PostDef[]; jobs: Job[] }> {
		const result = await firstValueFrom(
			this.apollo.query<{ stoRepairBoard: StoRepairBoardDto }>({
				query: GET_STO_REPAIR_BOARD,
				fetchPolicy: 'network-only',
			}),
		);

		const board = result.data.stoRepairBoard;
		return {
			allowCrossPostRepair: board.allowCrossPostRepair,
			posts: board.posts.map(post => ({
				id: post.code,
				name: [post.name, post.responsibleName].filter(Boolean).join(' '),
			})),
			jobs: board.jobs.map(job => this.mapJob(job)),
		};
	}

	async saveJobs(jobs: Job[]): Promise<void> {
		await firstValueFrom(
			this.apollo.mutate({
				mutation: SAVE_STO_REPAIR_JOBS,
				variables: {
					input: jobs.map(job => this.mapJobToSave(job)),
				},
			}),
		);
	}

	async deleteJob(jobId: string): Promise<boolean> {
		const result = await firstValueFrom(
			this.apollo.mutate<{ deleteStoRepairJob: boolean }>({
				mutation: DELETE_STO_REPAIR_JOB,
				variables: { jobId },
			}),
		);

		return result.data?.deleteStoRepairJob ?? false;
	}

	private mapJob(job: StoRepairJobDto): Job {
		return {
			id: job.id,
			name: job.name,
			car: job.car,
			plannedPickupAt: job.plannedPickupAt ? new Date(job.plannedPickupAt).getTime() : null,
			nameplate: job.nameplate ?? null,
			warehouseReceivedAt: job.warehouseReceivedAt
				? new Date(job.warehouseReceivedAt).getTime()
				: null,
			warehouseDriverName: job.warehouseDriverName ?? null,
			repairDispatchedAt: job.repairDispatchedAt
				? new Date(job.repairDispatchedAt).getTime()
				: null,
			repairDriverName: job.repairDriverName ?? null,
			returnedToWarehouseAt: job.returnedToWarehouseAt
				? new Date(job.returnedToWarehouseAt).getTime()
				: null,
			returnDriverName: job.returnDriverName ?? null,
			colorId: job.colorId,
			repairKanbanColumnId: job.repairKanbanColumnId,
			arrivalToStoAt: job.arrivalToStoAt ? new Date(job.arrivalToStoAt).getTime() : null,
			stageDiagnostic: job.stageDiagnostic ? this.mapStage('diagnostic', job.stageDiagnostic) : null,
			stageRepair: job.stageRepair ? this.mapStage('repair', job.stageRepair) : null,
			diagnosticDone: job.diagnosticDone,
			needsReplan: job.needsReplan,
			repairApprovalExpiresAt: job.repairApprovalExpiresAt
				? new Date(job.repairApprovalExpiresAt).getTime()
				: null,
			repairConfirmedAt: job.repairConfirmedAt
				? new Date(job.repairConfirmedAt).getTime()
				: undefined,
			repairReservedAt: job.repairReservedAt ? new Date(job.repairReservedAt).getTime() : undefined,
		};
	}

	private mapStage(kind: Stage['kind'], stage: StoRepairStageDto): Stage {
		return {
			kind,
			status: stage.status,
			postId: stage.postId,
			startSlot: stage.startSlot,
			duration: stage.duration,
		};
	}

	private mapJobToSave(job: Job): StoRepairJobSaveDto {
		return {
			id: job.id,
			name: job.name,
			car: job.car,
			plannedPickupAt: job.plannedPickupAt != null ? new Date(job.plannedPickupAt) : null,
			nameplate: job.nameplate?.trim() || null,
			warehouseReceivedAt: job.warehouseReceivedAt != null ? new Date(job.warehouseReceivedAt) : null,
			warehouseDriverName: job.warehouseDriverName?.trim() || null,
			repairDispatchedAt: job.repairDispatchedAt != null ? new Date(job.repairDispatchedAt) : null,
			repairDriverName: job.repairDriverName?.trim() || null,
			returnedToWarehouseAt:
				job.returnedToWarehouseAt != null ? new Date(job.returnedToWarehouseAt) : null,
			returnDriverName: job.returnDriverName?.trim() || null,
			colorId: job.colorId,
			repairKanbanColumnId: job.repairKanbanColumnId,
			arrivalToStoAt: job.arrivalToStoAt != null ? new Date(job.arrivalToStoAt) : null,
			diagnosticDone: job.diagnosticDone,
			needsReplan: job.needsReplan,
			repairApprovalExpiresAt:
				job.repairApprovalExpiresAt != null ? new Date(job.repairApprovalExpiresAt) : null,
			repairConfirmedAt: job.repairConfirmedAt != null ? new Date(job.repairConfirmedAt) : null,
			repairReservedAt: job.repairReservedAt != null ? new Date(job.repairReservedAt) : null,
			stageDiagnostic: job.stageDiagnostic
				? {
						status: job.stageDiagnostic.status,
						postId: job.stageDiagnostic.postId,
						startSlot: job.stageDiagnostic.startSlot,
						duration: job.stageDiagnostic.duration,
					}
				: null,
			stageRepair: job.stageRepair
				? {
						status: job.stageRepair.status,
						postId: job.stageRepair.postId,
						startSlot: job.stageRepair.startSlot,
						duration: job.stageRepair.duration,
					}
				: null,
		};
	}
}
