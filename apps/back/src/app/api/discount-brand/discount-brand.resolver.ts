import { Query, Resolver, Args, Int, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import {
	DiscountBrandRepository,
	DiscountBrandEntity,
	AccountEntity,
	BrandEntity,
	DiscountEntity,
} from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { DiscountBrandOutput } from './discount-brand.output';
import { DiscountBrandOutputMapper } from './discount-brand-output.mapper';
import { DiscountBrandUpdateInput } from './model/discount-brand-update.input';
import { DiscountBrandCreateInput } from './model/discount-brand-create.input';
import { EntityManager } from '@mikro-orm/postgresql';

@Resolver(() => DiscountBrandOutput)
@UseGuards(AuthGuard)
export class DiscountBrandResolver {
	constructor(
		private readonly discountBrandRepository: DiscountBrandRepository,
		private readonly discountBrandOutputMapper: DiscountBrandOutputMapper,
		private readonly em: EntityManager,
	) {}

	@Query(() => [DiscountBrandOutput])
	async discountBrands(
		@Args('accountId', { type: () => Int }) accountId: number,
	): Promise<DiscountBrandOutput[]> {
		const account = this.em.getReference(AccountEntity, accountId);
		const entities = await this.discountBrandRepository.find(
			{ account },
			{ populate: ['brand', 'discount', 'discountNew'] },
		);
		return entities.map(entity => this.discountBrandOutputMapper.entityToOutput(entity));
	}

	@Mutation(() => [DiscountBrandOutput])
	async updateDiscountBrands(
		@Args('input') input: DiscountBrandUpdateInput,
	): Promise<DiscountBrandOutput[]> {
		// Валидация входных данных
		if (!input) {
			throw new Error('Input is missing');
		}

		// Проверяем, что items существует и является массивом
		if (!input.items) {
			throw new Error('input.items is missing');
		}

		if (!Array.isArray(input.items)) {
			// Пытаемся преобразовать в массив, если это объект
			if (typeof input.items === 'object' && input.items !== null) {
				// Если это объект с числовыми ключами, преобразуем в массив
				const itemsArray = Object.values(input.items);
				if (Array.isArray(itemsArray)) {
					input.items = itemsArray as any;
				} else {
					throw new Error(
						`input.items must be an array, but got ${typeof input.items}: ${JSON.stringify(input.items)}`,
					);
				}
			} else {
				throw new Error(
					`input.items must be an array, but got ${typeof input.items}: ${JSON.stringify(input.items)}`,
				);
			}
		}

		const account = this.em.getReference(AccountEntity, input.accountId);

		// Получаем все существующие записи для аккаунта
		const existingEntities = await this.discountBrandRepository.find(
			{ account },
			{ populate: ['brand', 'discount', 'discountNew'] },
		);

		// Создаем мапу существующих записей по brandId
		const existingMap = new Map<number, DiscountBrandEntity>();
		for (const entity of existingEntities) {
			existingMap.set(entity.brand.id, entity);
		}

		// Создаем мапу новых записей по brandId
		const newItemsMap = new Map<number, (typeof input.items)[0]>();
		for (const item of input.items) {
			newItemsMap.set(item.brandId, item);
		}

		// Обновляем или создаем записи
		const result: DiscountBrandEntity[] = [];
		for (const item of input.items) {
			let entity = existingMap.get(item.brandId);

			if (entity) {
				// Обновляем существующую запись
				entity.discount = this.em.getReference(DiscountEntity, item.discountId);
				entity.active = item.active;
				if (item.discountNewId !== undefined) {
					entity.discountNew = item.discountNewId
						? this.em.getReference(DiscountEntity, item.discountNewId)
						: undefined;
				}
				result.push(entity);
			} else {
				// Создаем новую запись
				entity = this.em.create(DiscountBrandEntity, {
					account,
					brand: this.em.getReference(BrandEntity, item.brandId),
					discount: this.em.getReference(DiscountEntity, item.discountId),
					active: item.active,
					discountNew: item.discountNewId
						? this.em.getReference(DiscountEntity, item.discountNewId)
						: undefined,
				});
				result.push(entity);
			}
		}

		// Удаляем записи, которые не пришли с фронта
		for (const entity of existingEntities) {
			if (!newItemsMap.has(entity.brand.id)) {
				await this.em.removeAndFlush(entity);
			}
		}

		await this.em.persistAndFlush(result);

		return result.map(entity => this.discountBrandOutputMapper.entityToOutput(entity));
	}

	@Mutation(() => DiscountBrandOutput)
	async createDiscountBrand(
		@Args('input') input: DiscountBrandCreateInput,
	): Promise<DiscountBrandOutput> {
		const account = this.em.getReference(AccountEntity, input.accountId);
		const entity = this.em.create(DiscountBrandEntity, {
			account,
			brand: this.em.getReference(BrandEntity, input.brandId),
			discount: this.em.getReference(DiscountEntity, input.discountId),
			active: input.active,
			discountNew: input.discountNewId
				? this.em.getReference(DiscountEntity, input.discountNewId)
				: undefined,
		});
		await this.em.persistAndFlush(entity);
		return this.discountBrandOutputMapper.entityToOutput(entity);
	}
}
