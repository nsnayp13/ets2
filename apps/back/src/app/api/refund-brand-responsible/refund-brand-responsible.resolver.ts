import { Query, Resolver, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import {
	RefundBrandResponsibleService,
	RefundBrandDocumentService,
	RefundBrandResponsibleEntity,
} from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { RefundBrandResponsibleOutput } from './model/refund-brand-responsible.output';
import { RefundBrandResponsibleCreateInput } from './model/refund-brand-responsible-create.input';
import { RefundBrandResponsibleUpdateInput } from './model/refund-brand-responsible-update.input';
import { RefundDocumentOutput } from './model/refund-document.output';
import { RefundDocumentUploadInput } from './model/refund-document-upload.input';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	RefundBrandResponsibleUserOutput,
	RefundBrandResponsibleBrandOutput,
} from './model/refund-brand-responsible.output';

@Resolver(() => RefundBrandResponsibleOutput)
@UseGuards(AuthGuard)
export class RefundBrandResponsibleResolver {
	constructor(
		private readonly refundBrandResponsibleService: RefundBrandResponsibleService,
		private readonly refundBrandDocumentService: RefundBrandDocumentService,
		private readonly em: EntityManager,
	) {}

	private mapEntityToOutput(entity: RefundBrandResponsibleEntity): RefundBrandResponsibleOutput {
		// Безопасное получение ID из связей
		// Если связи не загружены, пытаемся получить ID из Reference или из raw данных
		const userId = entity.user?.id ?? (entity as unknown as { user_id?: number }).user_id;
		const brandId = entity.brand?.id ?? (entity as unknown as { brand_id?: number }).brand_id;

		// Проверяем, что entity имеет ID
		if (!entity.id) {
			throw new Error('Entity has no id');
		}

		// Проверяем, что userId и brandId определены
		if (!userId) {
			throw new Error(`User ID is undefined for entity with id ${entity.id}`);
		}
		if (!brandId) {
			throw new Error(`Brand ID is undefined for entity with id ${entity.id}`);
		}

		const user = entity.user
			? ({
					id: entity.user.id,
					name: entity.user.name ?? undefined,
					secondName: entity.user.secondName ?? undefined,
					lastName: entity.user.lastName ?? undefined,
					email: entity.user.email ?? undefined,
				} as RefundBrandResponsibleUserOutput)
			: ({ id: userId } as RefundBrandResponsibleUserOutput);
		const brand = entity.brand
			? ({
					id: entity.brand.id,
					code: entity.brand.code,
					name: entity.brand.name,
				} as RefundBrandResponsibleBrandOutput)
			: ({
					id: brandId,
					name: '—',
					code: undefined,
				} as RefundBrandResponsibleBrandOutput);
		return {
			id: entity.id,
			userId: userId,
			brandId: brandId,
			user,
			brand,
		};
	}

	@Query(() => [RefundBrandResponsibleOutput])
	async refundBrandResponsibles(): Promise<RefundBrandResponsibleOutput[]> {
		const entities = await this.refundBrandResponsibleService.findAll();
		await this.em.populate(entities, ['user', 'brand', 'brand.mainBrand']);
		return entities.map(entity => this.mapEntityToOutput(entity));
	}

	@Mutation(() => RefundBrandResponsibleOutput)
	async createRefundBrandResponsible(
		@Args('input', { type: () => RefundBrandResponsibleCreateInput })
		input: RefundBrandResponsibleCreateInput,
	): Promise<RefundBrandResponsibleOutput> {
		if (!input?.userId || !input?.brandId) {
			throw new Error(`Invalid input: userId=${input?.userId}, brandId=${input?.brandId}`);
		}

		const entity = await this.refundBrandResponsibleService.create(input.userId, input.brandId);
		return this.mapEntityToOutput(entity);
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

		const entity = await this.refundBrandResponsibleService.update(
			input.id,
			input.userId,
			input.brandId,
		);

		return this.mapEntityToOutput(entity);
	}

	@Mutation(() => Boolean)
	async deleteRefundBrandResponsible(
		@Args('id', { type: () => Int }) id: number,
	): Promise<boolean> {
		return this.refundBrandResponsibleService.delete(id);
	}

	@Query(() => [RefundDocumentOutput])
	async refundDocuments(
		@Args('refundBrandResponsibleId', { type: () => Int, nullable: true })
		refundBrandResponsibleId?: number,
	): Promise<RefundDocumentOutput[]> {
		const rows = await this.refundBrandDocumentService.findAllRaw(refundBrandResponsibleId);
		return rows.map(row => ({
			id: row.id,
			refundBrandResponsibleId: row.refundBrandResponsibleId,
			fileName: row.fileName ?? '',
			filePath: row.filePath ?? null,
		}));
	}

	@Mutation(() => RefundDocumentOutput)
	async uploadRefundDocument(
		@Args('input') input: RefundDocumentUploadInput,
	): Promise<RefundDocumentOutput> {
		const entity = await this.refundBrandDocumentService.create(
			input.refundBrandResponsibleId,
			input.fileName,
			input.filePath,
		);
		await this.em.populate(entity, ['refundBrandResponsible']);

		return {
			id: entity.id,
			refundBrandResponsibleId: entity.refundBrandResponsible.id,
			fileName: entity.fileName ?? '',
			filePath: entity.filePath ?? null,
		};
	}

	@Mutation(() => Boolean)
	async deleteRefundDocument(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		return this.refundBrandDocumentService.delete(id);
	}
}
