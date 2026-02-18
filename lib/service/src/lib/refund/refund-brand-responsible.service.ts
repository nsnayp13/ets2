import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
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
		const user = this.em.getReference(UserEntity, userId);
		const brand = this.em.getReference(BrandEntity, brandId);

		const existing = await this.em.findOne(RefundBrandResponsibleEntity, {
			user: userId,
			brand: brandId,
		});

		if (existing) {
			return existing;
		}

		const entity = new RefundBrandResponsibleEntity();
		entity.user = user;
		entity.brand = brand;

		await this.em.persistAndFlush(entity);
		return entity;
	}

	async update(
		id: number,
		userId: number,
		brandId: number,
	): Promise<RefundBrandResponsibleEntity> {
		const entity = await this.em.findOne(RefundBrandResponsibleEntity, id as any, {
			populate: ['user', 'brand'],
		});

		if (!entity) {
			throw new Error(`RefundBrandResponsible with id ${id} not found`);
		}

		entity.user = this.em.getReference(UserEntity, userId);
		entity.brand = this.em.getReference(BrandEntity, brandId);

		await this.em.flush();
		return entity;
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
