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
				populate: ['brand'],
				orderBy: { id: 'DESC' },
			},
		);
	}

	/** Документы настроек возврата по бренду (архив заявки по качеству). */
	async findByBrandIdForQualityArchive(brandId: number): Promise<RefundBrandResponsibleEntity | null> {
		if (!Number.isFinite(brandId) || brandId <= 0) {
			return null;
		}
		return this.em.findOne(
			RefundBrandResponsibleEntity,
			{ brand: brandId },
			{ populate: ['brand'] },
		);
	}

	async create(
		userId: number,
		brandId: number,
		fileIds?: number[] | null,
	): Promise<RefundBrandResponsibleEntity> {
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
			await this.em.populate(existing, ['user', 'brand']);
			// Та же пара user+brand уже есть — дописываем новые file_ids, иначе загрузка «теряется»
			if (fileIds !== undefined && fileIds?.length) {
				const merged = [...new Set([...(existing.fileIds ?? []), ...fileIds])];
				existing.fileIds = merged.length ? merged : null;
				await this.em.flush();
			}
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
		if (fileIds !== undefined) {
			entity.fileIds = fileIds?.length ? fileIds : null;
		}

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
					await this.em.populate(existing, ['user', 'brand']);
					if (fileIds !== undefined && fileIds?.length) {
						const merged = [...new Set([...(existing.fileIds ?? []), ...fileIds])];
						existing.fileIds = merged.length ? merged : null;
						await this.em.flush();
					}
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
					if (fileIds !== undefined && fileIds?.length) {
						const merged = [...new Set([...(existingByBrand.fileIds ?? []), ...fileIds])];
						existingByBrand.fileIds = merged.length ? merged : null;
						await this.em.flush();
					}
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
		fileIds?: number[] | null,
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

		const sameUserBrand = entity.user?.id === userId && entity.brand?.id === brandId;

		// Только список файлов изменился — раньше здесь был ранний return без flush, fileIds не сохранялись
		if (sameUserBrand) {
			if (fileIds !== undefined) {
				const next = fileIds?.length ? fileIds : null;
				const prevSorted = JSON.stringify([...(entity.fileIds ?? [])].sort((a, b) => a - b));
				const nextSorted = JSON.stringify([...(next ?? [])].sort((a, b) => a - b));
				if (prevSorted !== nextSorted) {
					entity.fileIds = next;
					await this.em.flush();
				}
			}
			await this.em.populate(entity, ['user', 'brand']);
			return entity;
		}

		const user = await this.em.findOne(UserEntity, userId);
		const brand = await this.em.findOne(BrandEntity, brandId);

		if (!user) {
			throw new Error(`User with id ${userId} not found`);
		}
		if (!brand) {
			throw new Error(`Brand with id ${brandId} not found`);
		}

		entity.user = user;
		entity.brand = brand;
		if (fileIds !== undefined) {
			entity.fileIds = fileIds?.length ? fileIds : null;
		}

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

	async appendFileId(responsibleId: number, fileId: number): Promise<RefundBrandResponsibleEntity> {
		const entity = await this.em.findOne(RefundBrandResponsibleEntity, responsibleId as any);
		if (!entity) {
			throw new Error(`RefundBrandResponsible with id ${responsibleId} not found`);
		}
		const next = [...(entity.fileIds ?? []), fileId].filter(
			(v, i, a) => a.indexOf(v) === i,
		);
		entity.fileIds = next;
		await this.em.flush();
		return entity;
	}

	async removeFileId(responsibleId: number, fileId: number): Promise<RefundBrandResponsibleEntity> {
		const entity = await this.em.findOne(RefundBrandResponsibleEntity, responsibleId as any);
		if (!entity) {
			throw new Error(`RefundBrandResponsible with id ${responsibleId} not found`);
		}
		const next = (entity.fileIds ?? []).filter(id => id !== fileId);
		entity.fileIds = next.length ? next : null;
		await this.em.flush();
		return entity;
	}
}
