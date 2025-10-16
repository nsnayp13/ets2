import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { DepartmentEntity } from './department.entity';
import { DepartmentMapEntity } from './department-map/department-map.entity';
import { DepartmentMapRepository } from './department-map/department-map.repository';
import { DepartmentRepository } from './department.repository';

@Injectable()
export class DepartmentService {
	constructor(
		@InjectRepository(DepartmentEntity)
		private readonly departmentRepository: DepartmentRepository,
		private readonly departmentMapRepo: DepartmentMapRepository,
	) {}

	getRepo() {
		return this.departmentRepository;
	}

	async findOne(id: number): Promise<DepartmentEntity> {
		return this.departmentRepository.findOne(id);
	}

	async findAll(): Promise<DepartmentEntity[]> {
		return this.departmentRepository.findAll();
	}

	// async findAllUser(): Promise<PartnerEntity[]> {
	// 	const em = this.orm.em.fork(); // Создаём новый EntityManager для запроса
	// 	const partners = await em.find(Partner, {}); // Получаем всех партнеров
	// 	await em.populate(partners, ['user']); // Загружаем связанные данные "user" для каждого партнера
	// 	return partners;
	// }

	async delete(id: number): Promise<boolean> {
		const department = await this.departmentRepository.findOne(id);
		if (!department) {
			throw new Error('Department not found');
		}
		await this.departmentRepository.nativeDelete(department);
		return true;
	}

	/**
	 * Получить PartnerMapEntity[] по fromId и toId (или массивам id)
	 */
	async getDepartmentMapByIds(): Promise<DepartmentMapEntity[]> {
		return this.departmentMapRepo.findAll({ populate: ['to', 'from'] });
	}

	/**
	 * Получить id всех priceList, являющихся localPrice у партнёров ("наши" priceList)
	 */
	async getOurPriceListIds(): Promise<number[]> {
		const departments = await this.departmentRepository.findAll({ populate: ['localPrice'] });
		return departments.map(p => p.localPrice?.id).filter((id): id is number => !!id);
	}
}
