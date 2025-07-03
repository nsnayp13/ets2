import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';

import { EntityRepository } from '@mikro-orm/postgresql';

import { PartnerEntity } from './partner.entity';
import { EntityManager, MikroORM } from '@mikro-orm/core';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';

@Injectable()
export class DepartmentService {
	constructor(
		@InjectRepository(PartnerEntity)
		private readonly departmentRepository: EntityRepository<PartnerEntity>,
		private readonly orm: MikroORM,
		private readonly em: EntityManager,
		@InjectRepository(PartnerMapEntity)
		private readonly partnerMapRepo: EntityRepository<PartnerMapEntity>,
	) {}

	getRepo() {
		return this.departmentRepository;
	}

	async findOne(id: number): Promise<PartnerEntity> {
		return this.departmentRepository.findOne(id);
	}

	async findAll(): Promise<PartnerEntity[]> {
		return this.departmentRepository.findAll();
	}

	// async findAllUser(): Promise<PartnerEntity[]> {
	// 	const em = this.orm.em.fork(); // Создаём новый EntityManager для запроса
	// 	const partners = await em.find(Partner, {}); // Получаем всех партнеров
	// 	await em.populate(partners, ['user']); // Загружаем связанные данные "user" для каждого партнера
	// 	return partners;
	// }

	async delete(id: number): Promise<boolean> {
		const partner = await this.departmentRepository.findOne(id);
		if (!partner) {
			throw new Error('Partner not found');
		}
		await this.departmentRepository.nativeDelete(partner);
		return true;
	}

	/**
	 * Получить PartnerMapEntity[] по fromId и toId (или массивам id)
	 */
	async getDepartmentMapByIds(): Promise<PartnerMapEntity[]> {
		return this.partnerMapRepo.findAll({ populate: ['to', 'from'] });
	}

	/**
	 * Получить id всех priceList, являющихся localPrice у партнёров ("наши" priceList)
	 */
	async getOurPriceListIds(): Promise<number[]> {
		const partners = await this.departmentRepository.findAll({ populate: ['localPrice'] });
		return partners.map(p => p.localPrice?.id).filter((id): id is number => !!id);
	}
}
