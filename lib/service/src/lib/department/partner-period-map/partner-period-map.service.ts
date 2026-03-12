import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/postgresql';
import { DepartmentEntity } from '../department.entity';
import { PartnerPeriodTypeEntity } from '../partner-period-type/partner-period-type.entity';
import { PartnerPeriodMapEntity } from './partner-period-map.entity';
import { PartnerPeriodMapRepository } from './partner-period-map.repository';
import { PartnerPeriodMapSaveDirectionsType } from './partner-period-map.types';

@Injectable()
export class PartnerPeriodMapService {
	constructor(
		@InjectRepository(PartnerPeriodMapEntity)
		private readonly partnerPeriodMapRepo: PartnerPeriodMapRepository,
		private readonly em: EntityManager,
	) {}

	/**
	 * Сохранить направления сроков от одного подразделения ко всем остальным для заданного типа периода
	 */
	async saveDirections(
		data: PartnerPeriodMapSaveDirectionsType,
	): Promise<PartnerPeriodMapEntity[]> {
		const periodTypeRef = this.em.getReference(PartnerPeriodTypeEntity, data.periodTypeId);
		const fromDepartment = this.em.getReference(DepartmentEntity, data.fromId);

		const existingMaps = await this.partnerPeriodMapRepo.filter({
			periodTypeId: data.periodTypeId,
			fromId: data.fromId,
		});

		const existingMapByToId = new Map<number, PartnerPeriodMapEntity>();
		for (const map of existingMaps) {
			existingMapByToId.set(map.to.id, map);
		}

		const resultMaps: PartnerPeriodMapEntity[] = [];
		for (const direction of data.directions) {
			const toDepartment = this.em.getReference(DepartmentEntity, direction.toId);
			const existingMap = existingMapByToId.get(direction.toId);

			if (existingMap) {
				existingMap.days = direction.days;
				resultMaps.push(existingMap);
			} else {
				const newMap = this.em.create(PartnerPeriodMapEntity, {
					periodType: periodTypeRef,
					from: fromDepartment,
					to: toDepartment,
					days: direction.days,
				});
				resultMaps.push(newMap);
			}
		}

		await this.em.persistAndFlush(resultMaps);
		await this.em.populate(resultMaps, ['periodType', 'from', 'to']);

		return resultMaps;
	}
}
