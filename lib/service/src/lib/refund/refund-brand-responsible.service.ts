import { Injectable } from '@nestjs/common';
import { EntityManager, UniqueConstraintViolationException } from '@mikro-orm/postgresql';
import { RefundBrandResponsibleEntity } from './refund-brand-responsible.entity';
import { UserEntity } from '../user/user.entity';
import { BrandEntity } from '../testEntity/brand.entity';

@Injectable()
export class RefundBrandResponsibleService {
	constructor(private readonly em: EntityManager) {}

	async findAll(): Promise<RefundBrandResponsibleEntity[]> {
		return this.em.find(
			RefundBrandResponsibleEntity,
			{},
			{
				populate: ['user', 'brand'],
				orderBy: { id: 'DESC' },
			},
		);
	}

	async create(userId: number, brandId: number): Promise<RefundBrandResponsibleEntity> {
		// Валидация входных данных
		if (userId === undefined || userId === null || brandId === undefined || brandId === null) {
			throw new Error(
				`userId and brandId are required. Received: userId=${userId}, brandId=${brandId}`,
			);
		}

		// Проверяем, существует ли уже такая привязка через QueryBuilder с raw SQL
		const existing = await this.em
			.createQueryBuilder(RefundBrandResponsibleEntity, 'r')
			.where('r.user_id = ? AND r.brand_id = ?', [userId, brandId])
			.getSingleResult();

		if (existing) {
			// Загружаем с populate если нужно
			await this.em.populate(existing, ['user', 'brand']);
			return existing;
		}

		// Простое создание: используем findOne для получения полных сущностей
		const user = await this.em.findOne(UserEntity, userId);
		const brand = await this.em.findOne(BrandEntity, brandId);

		if (!user) {
			throw new Error(`User with id ${userId} not found`);
		}
		if (!brand) {
			throw new Error(`Brand with id ${brandId} not found`);
		}

		const entity = new RefundBrandResponsibleEntity();
		entity.user = user;
		entity.brand = brand;

		try {
			await this.em.persistAndFlush(entity);

			// Загружаем с populate для гарантии
			await this.em.populate(entity, ['user', 'brand']);

			return entity;
		} catch (error) {
			// Обрабатываем ошибку уникального ограничения
			if (error instanceof UniqueConstraintViolationException) {
				// Пытаемся найти существующую запись по комбинации user_id и brand_id
				const existingList = await this.em
					.createQueryBuilder(RefundBrandResponsibleEntity, 'r')
					.where('r.user_id = ? AND r.brand_id = ?', [userId, brandId])
					.getResult();

				if (existingList && existingList.length > 0) {
					const existing = existingList[0];
					// Загружаем с populate если нужно
					await this.em.populate(existing, ['user', 'brand']);
					return existing;
				}

				// Если не нашли по комбинации, возможно уникальное ограничение только на brand_id
				// Ищем по brand_id
				const existingByBrandList = await this.em
					.createQueryBuilder(RefundBrandResponsibleEntity, 'r')
					.where('r.brand_id = ?', [brandId])
					.getResult();

				if (existingByBrandList && existingByBrandList.length > 0) {
					const existingByBrand = existingByBrandList[0];
					await this.em.populate(existingByBrand, ['user', 'brand']);
					return existingByBrand;
				}

				// Если не нашли, пробрасываем ошибку дальше
				throw new Error(
					`Unique constraint violation for brand_id=${brandId}. Existing record not found.`,
				);
			}

			// Пробрасываем другие ошибки
			throw error;
		}
	}

	async update(
		id: number,
		userId: number,
		brandId: number,
	): Promise<RefundBrandResponsibleEntity> {
		// Валидация входных данных
		if (userId === undefined || userId === null || brandId === undefined || brandId === null) {
			throw new Error(
				`userId and brandId are required. Received: userId=${userId}, brandId=${brandId}`,
			);
		}

		const entity = await this.em.findOne(RefundBrandResponsibleEntity, id as any, {
			populate: ['user', 'brand'],
		});

		if (!entity) {
			throw new Error(`RefundBrandResponsible with id ${id} not found`);
		}

		// Проверяем, не изменились ли значения
		if (entity.user?.id === userId && entity.brand?.id === brandId) {
			// Значения не изменились, просто возвращаем существующую сущность
			return entity;
		}

		// Загружаем полные сущности для user и brand
		const user = await this.em.findOne(UserEntity, userId);
		const brand = await this.em.findOne(BrandEntity, brandId);

		if (!user) {
			throw new Error(`User with id ${userId} not found`);
		}
		if (!brand) {
			throw new Error(`Brand with id ${brandId} not found`);
		}

		// Обновляем связи
		entity.user = user;
		entity.brand = brand;

		try {
			await this.em.flush();

			// Загружаем с populate для гарантии
			await this.em.populate(entity, ['user', 'brand']);

			return entity;
		} catch (error) {
			// Обрабатываем ошибку уникального ограничения при обновлении
			if (error instanceof UniqueConstraintViolationException) {
				// Пытаемся найти существующую запись по новой комбинации
				const existingList = await this.em
					.createQueryBuilder(RefundBrandResponsibleEntity, 'r')
					.where('r.user_id = ? AND r.brand_id = ?', [userId, brandId])
					.getResult();

				if (existingList && existingList.length > 0) {
					const existing = existingList[0];
					await this.em.populate(existing, ['user', 'brand']);
					return existing;
				}

				throw new Error(
					`Unique constraint violation when updating. Cannot update to user_id=${userId}, brand_id=${brandId} - combination already exists.`,
				);
			}

			// Пробрасываем другие ошибки
			throw error;
		}
	}

	async delete(id: number): Promise<boolean> {
		const entity = await this.em.findOne(RefundBrandResponsibleEntity, id as any);
		if (!entity) {
			return false;
		}

		await this.em.removeAndFlush(entity);
		return true;
	}
}
