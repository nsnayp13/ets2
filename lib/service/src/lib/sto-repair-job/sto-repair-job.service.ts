import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { StoPostEntity } from '../sto-post/sto-post.entity';
import { StoPostRepository } from '../sto-post/sto-post.repository';
import { UserEntity } from '../user/user.entity';
import { StoRepairJobEntity } from './sto-repair-job.entity';
import { StoRepairJobRepository } from './sto-repair-job.repository';
import { StoRepairStageEntity } from './sto-repair-stage.entity';
import {
	SaveStoRepairJobType,
	SaveStoRepairStageType,
	StoRepairStageKind,
} from './sto-repair-job.types';

@Injectable()
export class StoRepairJobService {
	constructor(
		private readonly em: EntityManager,
		private readonly stoRepairJobRepository: StoRepairJobRepository,
		private readonly stoPostRepository: StoPostRepository,
	) {}

	async getBoardJobs(): Promise<StoRepairJobEntity[]> {
		return this.stoRepairJobRepository.findBoardJobs();
	}

	async saveJob(input: SaveStoRepairJobType): Promise<StoRepairJobEntity> {
		const existingEntity = await this.stoRepairJobRepository.findOne(
			{ code: input.id },
			{ populate: ['createdBy', 'stages', 'stages.post'] },
		);
		this.validateJobInput(input, !existingEntity);
		let entity: StoRepairJobEntity;

		if (!existingEntity) {
			entity = this.em.create(StoRepairJobEntity, {
				code: input.id,
			});
			if (input.createdByUserId) {
				entity.createdBy = this.em.getReference(UserEntity, input.createdByUserId);
			}
		} else {
			entity = existingEntity;
		}

		entity.name = input.name;
		entity.car = input.car;
		entity.plannedPickupAt = input.plannedPickupAt ?? null;
		entity.nameplate = input.nameplate?.trim() || null;
		entity.warehouseReceivedAt = input.warehouseReceivedAt ?? null;
		entity.warehouseDriverName = input.warehouseDriverName?.trim() || null;
		entity.repairDispatchedAt = input.repairDispatchedAt ?? null;
		entity.repairDriverName = input.repairDriverName?.trim() || null;
		entity.returnedToWarehouseAt = input.returnedToWarehouseAt ?? null;
		entity.returnDriverName = input.returnDriverName?.trim() || null;
		entity.colorId = input.colorId;
		entity.repairKanbanColumnId = input.repairKanbanColumnId;
		entity.arrivalToStoAt = input.arrivalToStoAt;
		entity.diagnosticDone = input.diagnosticDone;
		entity.needsReplan = input.needsReplan;
		entity.repairApprovalExpiresAt = input.repairApprovalExpiresAt;
		entity.repairConfirmedAt = input.repairConfirmedAt ?? null;
		entity.repairReservedAt = input.repairReservedAt ?? null;

		const stagePostCodes = [input.stageDiagnostic?.postId, input.stageRepair?.postId].filter(
			(postId): postId is string => Boolean(postId),
		);
		const posts = stagePostCodes.length
			? await this.stoPostRepository.find({ code: { $in: stagePostCodes } })
			: [];
		const postByCode = new Map(posts.map(post => [post.code, post]));

		this.syncStage(entity, 'diagnostic', input.stageDiagnostic, postByCode);
		this.syncStage(entity, 'repair', input.stageRepair, postByCode);

		await this.em.persistAndFlush(entity);

		const saved = await this.stoRepairJobRepository.findOne(
			{ code: entity.code },
			{ populate: ['createdBy', 'stages', 'stages.post'] },
		);
		if (!saved) {
			throw new NotFoundException(`Sto repair job ${entity.code} was not found after save`);
		}
		return saved;
	}

	async saveJobs(inputs: SaveStoRepairJobType[]): Promise<StoRepairJobEntity[]> {
		const savedCodes: string[] = [];

		for (const input of inputs) {
			const saved = await this.saveJob(input);
			savedCodes.push(saved.code);
		}

		if (savedCodes.length === 0) {
			return [];
		}

		return this.stoRepairJobRepository.find(
			{ code: { $in: savedCodes } },
			{
				populate: ['createdBy', 'stages', 'stages.post'],
			},
		);
	}

	async deleteJob(jobCode: string): Promise<boolean> {
		const entity = await this.stoRepairJobRepository.findOne({ code: jobCode });
		if (!entity) {
			return false;
		}

		await this.em.removeAndFlush(entity);
		return true;
	}

	private validateJobInput(input: SaveStoRepairJobType, isCreate: boolean): void {
		const requiredOnCreate = !input.plannedPickupAt || !input.nameplate?.trim();
		if (isCreate && requiredOnCreate) {
			throw new BadRequestException(
				'При создании заявки обязательны: планируемая дата забора агрегата и шильдик',
			);
		}

		const warehouseOk =
			Boolean(input.warehouseReceivedAt) && Boolean(input.warehouseDriverName?.trim());
		const repairDispatchOk =
			Boolean(input.repairDispatchedAt) && Boolean(input.repairDriverName?.trim());
		const returnOk =
			Boolean(input.returnedToWarehouseAt) && Boolean(input.returnDriverName?.trim());

		/**
		 * Склад нельзя «обойти»: даже при переходе сразу на СТО (`delivery-to-repair`) нужны
		 * дата поступления на склад и водитель. Дополнительно для «на СТО» — отправка в ремзону.
		 */
		const pastRepairRequest = input.repairKanbanColumnId !== 'repair-request';
		if (pastRepairRequest && !warehouseOk) {
			throw new BadRequestException(
				'Обязательны фактическая дата поступления на склад и водитель (в том числе при отправке сразу на СТО).',
			);
		}

		if (input.repairKanbanColumnId === 'delivery-to-repair' && !repairDispatchOk) {
			throw new BadRequestException(
				'Для этапа «Доставлено на СТО» обязательны фактическая дата отправки в ремонт и водитель',
			);
		}

		if (input.repairKanbanColumnId === 'warehouse-return' && !returnOk) {
			throw new BadRequestException(
				'Для этапа «Возвращена на склад» обязательны фактическая дата возврата и водитель',
			);
		}
	}

	private syncStage(
		job: StoRepairJobEntity,
		kind: StoRepairStageKind,
		stageInput: SaveStoRepairStageType | null,
		postByCode: Map<string, StoPostEntity>,
	): void {
		const existing = job.stages.getItems().find(stage => stage.kind === kind);

		if (!stageInput) {
			if (existing) {
				job.stages.remove(existing);
			}
			return;
		}

		const post = postByCode.get(stageInput.postId);
		if (!post) {
			throw new NotFoundException(`Sto post with code ${stageInput.postId} not found`);
		}

		const stage =
			existing ??
			this.em.create(StoRepairStageEntity, {
				job,
				kind,
			});

		stage.job = job;
		stage.kind = kind;
		stage.status = stageInput.status;
		stage.post = post;
		stage.startSlot = stageInput.startSlot;
		stage.duration = stageInput.duration;

		if (!existing) {
			job.stages.add(stage);
		}
	}
}
