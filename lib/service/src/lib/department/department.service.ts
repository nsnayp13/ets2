import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/postgresql';
import { DepartmentEntity } from './department.entity';
import { DepartmentMapEntity } from './department-map/department-map.entity';
import { DepartmentMapRepository } from './department-map/department-map.repository';
import { DepartmentMapSaveDirectionsType } from './department-map/department-map.types';
import { DepartmentRepository } from './department.repository';

@Injectable()
export class DepartmentService {
	constructor(
		@InjectRepository(DepartmentEntity)
		private readonly departmentRepository: DepartmentRepository,
		private readonly departmentMapRepo: DepartmentMapRepository,
		private readonly em: EntityManager,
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
	 * Получить DepartmentMapEntity[] по fromId и toId (или массивам id)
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

	/**
	 * Сохранить направления от одного DepartmentFrom ко всем остальным
	 * Обновляет существующие записи или создает новые, не удаляет существующие
	 */
	async saveDirections(data: DepartmentMapSaveDirectionsType): Promise<DepartmentMapEntity[]> {
		const fromDepartment = this.em.getReference(DepartmentEntity, data.fromId);

		// Получаем все существующие направления от этого fromId
		const existingMaps = await this.departmentMapRepo.filter({ fromId: data.fromId });

		// Создаем мапу существующих записей по toId для быстрого поиска
		const existingMapByToId = new Map<number, DepartmentMapEntity>();
		for (const map of existingMaps) {
			existingMapByToId.set(map.to.id, map);
		}

		// Обрабатываем каждое направление
		const resultMaps: DepartmentMapEntity[] = [];
		for (const direction of data.directions) {
			const toDepartment = this.em.getReference(DepartmentEntity, direction.toId);
			const existingMap = existingMapByToId.get(direction.toId);

			if (existingMap) {
				// Обновляем существующую запись
				existingMap.srok = direction.srok;
				existingMap.coef = direction.coef ?? 1;
				existingMap.airTimeframe = direction.airTimeframe ?? null;
				existingMap.airPrice = direction.airPrice ?? null;
				existingMap.active = direction.active ?? true;
				existingMap.airActive = direction.airActive ?? false;
				resultMaps.push(existingMap);
			} else {
				// Создаем новую запись
				const newMap = this.em.create(DepartmentMapEntity, {
					from: fromDepartment,
					to: toDepartment,
					srok: direction.srok,
					coef: direction.coef ?? 1,
					airTimeframe: direction.airTimeframe ?? null,
					airPrice: direction.airPrice ?? null,
					active: direction.active ?? true,
					airActive: direction.airActive ?? false,
				});
				resultMaps.push(newMap);
			}
		}

		await this.em.persistAndFlush(resultMaps);

		// Популируем связи для возврата
		await this.em.populate(resultMaps, ['from', 'to']);

		return resultMaps;
	}
}
