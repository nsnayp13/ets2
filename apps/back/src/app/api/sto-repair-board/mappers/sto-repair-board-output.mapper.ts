import { Injectable } from '@nestjs/common';
import { StoPostEntity, StoRepairJobEntity, StoRepairStageEntity } from '@ets/service';
import { StoPostOutput } from '../model/sto-post.output';
import { StoRepairBoardOutput } from '../model/sto-repair-board.output';
import { StoRepairJobOutput } from '../model/sto-repair-job.output';
import { StoRepairStageOutput } from '../model/sto-repair-stage.output';

@Injectable()
export class StoRepairBoardOutputMapper {
	mapBoard(posts: StoPostEntity[], jobs: StoRepairJobEntity[]): StoRepairBoardOutput {
		return {
			allowCrossPostRepair: false,
			posts: posts.map(post => this.mapPost(post)),
			jobs: jobs.map(job => this.mapJob(job)),
		};
	}

	mapPost(post: StoPostEntity): StoPostOutput {
		return {
			id: post.id,
			code: post.code,
			name: post.name,
			responsibleName: post.responsibleName,
			sortOrder: post.sortOrder,
			isActive: post.isActive,
		};
	}

	mapJob(job: StoRepairJobEntity): StoRepairJobOutput {
		const diagnostic = job.stages.getItems().find(stage => stage.kind === 'diagnostic') ?? null;
		const repair = job.stages.getItems().find(stage => stage.kind === 'repair') ?? null;

		return {
			id: job.code,
			name: job.name,
			car: job.car,
			createdByUserId: job.createdBy?.id ?? null,
			plannedPickupAt: job.plannedPickupAt ?? null,
			nameplate: job.nameplate ?? null,
			warehouseReceivedAt: job.warehouseReceivedAt ?? null,
			warehouseDriverName: job.warehouseDriverName ?? null,
			repairDispatchedAt: job.repairDispatchedAt ?? null,
			repairDriverName: job.repairDriverName ?? null,
			returnedToWarehouseAt: job.returnedToWarehouseAt ?? null,
			returnDriverName: job.returnDriverName ?? null,
			colorId: job.colorId,
			repairKanbanColumnId: job.repairKanbanColumnId,
			arrivalToStoAt: job.arrivalToStoAt ?? null,
			diagnosticDone: job.diagnosticDone,
			needsReplan: job.needsReplan,
			repairApprovalExpiresAt: job.repairApprovalExpiresAt ?? null,
			repairConfirmedAt: job.repairConfirmedAt ?? null,
			repairReservedAt: job.repairReservedAt ?? null,
			dateCreate: job.dateCreate,
			dateModified: job.dateModified,
			stageDiagnostic: diagnostic ? this.mapStage(diagnostic) : null,
			stageRepair: repair ? this.mapStage(repair) : null,
		};
	}

	private mapStage(stage: StoRepairStageEntity): StoRepairStageOutput {
		return {
			status: stage.status,
			postId: stage.post.code,
			startSlot: stage.startSlot,
			duration: stage.duration,
		};
	}
}
