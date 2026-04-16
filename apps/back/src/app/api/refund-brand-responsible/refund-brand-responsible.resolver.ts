import { Query, Resolver, Mutation, Args, Int } from '@nestjs/graphql';
import { NotFoundException, UseGuards } from '@nestjs/common';
import {
	RefundBrandResponsibleService,
	RefundBrandDocumentService,
	RefundBrandResponsibleEntity,
	FileEntity,
} from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { RefundBrandResponsibleOutput } from './model/refund-brand-responsible.output';
import { RefundBrandResponsibleCreateInput } from './model/refund-brand-responsible-create.input';
import { RefundBrandResponsibleUpdateInput } from './model/refund-brand-responsible-update.input';
import { RefundDocumentOutput } from './model/refund-document.output';
import { EntityManager } from '@mikro-orm/postgresql';
import { FileService } from '../file/file.service';

/**
 * Корневые query/mutation для настроек возврата по бренду.
 * Скаляры в `RefundBrandResponsibleOutput`; `user`, `brand`, `files` — в `RefundBrandResponsibleOutputResolver`.
 */
@Resolver()
@UseGuards(AuthGuard)
export class RefundBrandResponsibleResolver {
	constructor(
		private readonly refundBrandResponsibleService: RefundBrandResponsibleService,
		private readonly refundBrandDocumentService: RefundBrandDocumentService,
		private readonly em: EntityManager,
		private readonly fileService: FileService,
	) {}

	private mapEntityToScalars(entity: RefundBrandResponsibleEntity): RefundBrandResponsibleOutput {
		const userId = entity.user?.id ?? (entity as unknown as { user_id?: number }).user_id;
		const brandId = entity.brand?.id ?? (entity as unknown as { brand_id?: number }).brand_id;

		if (!entity.id) {
			throw new Error('Entity has no id');
		}
		if (!userId) {
			throw new Error(`User ID is undefined for entity with id ${entity.id}`);
		}
		if (!brandId) {
			throw new Error(`Brand ID is undefined for entity with id ${entity.id}`);
		}

		return {
			id: entity.id,
			userId,
			brandId,
			fileIds: entity.fileIds ?? [],
		};
	}

	private async deleteFileIdsIfRemoved(
		previousIds: number[] | null | undefined,
		nextIds: number[] | null | undefined,
	): Promise<void> {
		const prev = new Set(previousIds ?? []);
		const next = new Set(nextIds ?? []);
		for (const id of prev) {
			if (!next.has(id)) {
				await this.fileService.deleteFileEntity(id);
			}
		}
	}

	@Query(() => [RefundBrandResponsibleOutput])
	async refundBrandResponsibles(): Promise<RefundBrandResponsibleOutput[]> {
		const entities = await this.refundBrandResponsibleService.findAll();
		return entities.map(e => this.mapEntityToScalars(e));
	}

	@Mutation(() => RefundBrandResponsibleOutput)
	async createRefundBrandResponsible(
		@Args('input', { type: () => RefundBrandResponsibleCreateInput })
		input: RefundBrandResponsibleCreateInput,
	): Promise<RefundBrandResponsibleOutput> {
		if (!input?.userId || !input?.brandId) {
			throw new Error(`Invalid input: userId=${input?.userId}, brandId=${input?.brandId}`);
		}

		const entity = await this.refundBrandResponsibleService.create(
			input.userId,
			input.brandId,
			input.fileIds,
		);
		return this.mapEntityToScalars(entity);
	}

	@Mutation(() => RefundBrandResponsibleOutput)
	async updateRefundBrandResponsible(
		@Args('input', { type: () => RefundBrandResponsibleUpdateInput })
		input: RefundBrandResponsibleUpdateInput,
	): Promise<RefundBrandResponsibleOutput> {
		if (!input?.id) {
			throw new Error(`Input id is required. Received: id=${input?.id}`);
		}
		if (!input?.userId || !input?.brandId) {
			throw new Error(
				`Input userId and brandId are required. Received: userId=${input?.userId}, brandId=${input?.brandId}`,
			);
		}

		const before = await this.em.findOne(RefundBrandResponsibleEntity, input.id);
		if (!before) {
			throw new NotFoundException(`Refund brand responsible ${input.id} not found`);
		}

		if (input.fileIds !== undefined) {
			await this.deleteFileIdsIfRemoved(before.fileIds, input.fileIds);
		}

		const entity = await this.refundBrandResponsibleService.update(
			input.id,
			input.userId,
			input.brandId,
			input.fileIds,
		);

		return this.mapEntityToScalars(entity);
	}

	@Mutation(() => Boolean)
	async deleteRefundBrandResponsible(
		@Args('id', { type: () => Int }) id: number,
	): Promise<boolean> {
		const entity = await this.em.findOne(RefundBrandResponsibleEntity, id as any);
		if (entity?.fileIds?.length) {
			for (const fid of entity.fileIds) {
				await this.fileService.deleteFileEntity(fid);
			}
		}
		return this.refundBrandResponsibleService.delete(id);
	}

	/** Legacy / отладка: документы из `public.file` и старые строки refund_brand_documents. */
	@Query(() => [RefundDocumentOutput])
	async refundDocuments(
		@Args('refundBrandResponsibleId', { type: () => Int, nullable: true })
		refundBrandResponsibleId?: number,
	): Promise<RefundDocumentOutput[]> {
		const where = refundBrandResponsibleId != null ? { id: refundBrandResponsibleId } : {};
		const responsibles = await this.em.find(RefundBrandResponsibleEntity, where, {
			orderBy: { id: 'DESC' },
		});

		const out: RefundDocumentOutput[] = [];

		for (const r of responsibles) {
			for (const fid of r.fileIds ?? []) {
				const f = await this.em.findOne(FileEntity, fid as any);
				if (f) {
					out.push({
						id: f.id,
						refundBrandResponsibleId: r.id,
						fileName: f.filename,
						filePath: f.filepath,
					});
				}
			}
		}

		const legacyRows = await this.refundBrandDocumentService.findAllRaw(refundBrandResponsibleId);
		for (const row of legacyRows) {
			out.push({
				id: row.id,
				refundBrandResponsibleId: row.refundBrandResponsibleId,
				fileName: row.fileName ?? '',
				filePath: row.filePath ?? null,
			});
		}

		return out.sort((a, b) => b.id - a.id);
	}

	@Mutation(() => Boolean)
	async deleteRefundDocument(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		const fileEntity = await this.em.findOne(FileEntity, id as any);
		if (fileEntity) {
			const responsibles = await this.em.find(RefundBrandResponsibleEntity, {});
			const parent = responsibles.find(r => (r.fileIds ?? []).includes(id));
			if (parent) {
				await this.refundBrandResponsibleService.removeFileId(parent.id, id);
			}
			await this.fileService.deleteFileEntity(id);
			return true;
		}
		return this.refundBrandDocumentService.delete(id);
	}
}
