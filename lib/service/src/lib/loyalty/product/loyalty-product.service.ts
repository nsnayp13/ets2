import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { LoyaltyProductEntity } from './loyalty-product.entity';
import { LoyaltyProductParamEntity } from './loyalty-product-param.entity';
import { ProductEntity } from '../../product/product.entity';
import {
	LoyaltyProductCreateType,
	LoyaltyProductUpdateType,
} from './loyalty-product.types';

@Injectable()
export class LoyaltyProductService {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Найти один продукт лояльности по id с параметрами и продуктами (без изображений).
	 */
	async findOne(id: string): Promise<LoyaltyProductEntity | null> {
		return this.em.findOne(
			LoyaltyProductEntity,
			{ id },
			{
				populate: [
					'images',
					'loyaltyProductParams',
					'loyaltyProductParams.product',
					'loyaltyProductParams.product.brand',
					'loyaltyProductParams.product.loyaltyOffers',
					'loyaltyProductParams.product.loyaltyOffers.department',
				],
			},
		);
	}

	async create(dto: LoyaltyProductCreateType): Promise<LoyaltyProductEntity> {
		const product = this.em.create(LoyaltyProductEntity, {
			name: dto.name,
			description: dto.description ?? undefined,
			price: dto.price,
			enabled: dto.enabled ?? true,
			selfmade: dto.selfmade ?? false,
			onOrder: dto.onOrder ?? false,
			basketProgram: dto.basketProgram ?? false,
			basketProgramMinSum: dto.basketProgramMinSum,
			typeId: dto.typeId,
			max: dto.max ?? 1,
			fileIds: dto.fileIds ?? null,
		});
		await this.em.persist(product);

		if (dto.params && dto.params.length > 0) {
			for (const p of dto.params) {
				const catalogProduct = await this.em.findOne(ProductEntity, p.productId);
				if (!catalogProduct) {
					throw new NotFoundException(
						`Product with ID ${p.productId} not found`,
					);
				}
				const param = this.em.create(LoyaltyProductParamEntity, {
					loyaltyProduct: product,
					product: catalogProduct,
					paramValue: p.paramValue ?? undefined,
				});
				await this.em.persist(param);
			}
		}

		await this.em.flush();
		return product;
	}

	async update(
		id: string,
		dto: LoyaltyProductUpdateType,
	): Promise<LoyaltyProductEntity> {
		const product = await this.em.findOne(LoyaltyProductEntity, { id }, {
			populate: ['loyaltyProductParams'],
		});
		if (!product) {
			throw new NotFoundException(`Loyalty product with ID ${id} not found`);
		}

		product.name = dto.name;
		if (dto.description !== undefined) product.description = dto.description;
		product.price = dto.price;
		if (dto.enabled !== undefined) product.enabled = dto.enabled;
		if (dto.selfmade !== undefined) product.selfmade = dto.selfmade;
		if (dto.onOrder !== undefined) product.onOrder = dto.onOrder;
		if (dto.basketProgram !== undefined) product.basketProgram = dto.basketProgram;
		if (dto.basketProgramMinSum !== undefined)
			product.basketProgramMinSum = dto.basketProgramMinSum;
		if (dto.typeId !== undefined) product.typeId = dto.typeId;
		if (dto.max !== undefined) product.max = dto.max;
		if (dto.fileIds !== undefined) product.fileIds = dto.fileIds ?? null;

		if (dto.params !== undefined) {
			const existingParams = product.loyaltyProductParams.getItems();
			const incomingIds = new Set(
				(dto.params as { productId: number; paramValue?: string }[]).map(
					(x) => x.productId,
				),
			);
			for (const existing of existingParams) {
				if (!incomingIds.has(existing.product.id)) {
					this.em.remove(existing);
				}
			}
			for (const p of dto.params) {
				const catalogProduct = await this.em.findOne(ProductEntity, p.productId);
				if (!catalogProduct) {
					throw new NotFoundException(
						`Product with ID ${p.productId} not found`,
					);
				}
				const existingParam = existingParams.find(
					(ep) => ep.product.id === p.productId,
				);
				if (existingParam) {
					existingParam.paramValue = p.paramValue ?? undefined;
				} else {
					const param = this.em.create(LoyaltyProductParamEntity, {
						loyaltyProduct: product,
						product: catalogProduct,
						paramValue: p.paramValue ?? undefined,
					});
					await this.em.persist(param);
				}
			}
		}

		await this.em.flush();
		return product;
	}
}
