import { Injectable, Scope } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import DataLoader from 'dataloader';
import { BonusPersonDepartmentEntity } from '@ets/service';

/**
 * OzonDepartmentDataLoader - DataLoader для загрузки подразделений бонусных лиц
 *
 * @description DataLoader для эффективной загрузки подразделений для бонусных лиц.
 * Решает проблему N+1 запросов при загрузке подразделений для множества бонусных лиц.
 */
@Injectable({ scope: Scope.REQUEST })
export class OzonDepartmentDataLoader {
	private departmentsLoader: DataLoader<string, BonusPersonDepartmentEntity[]>;

	constructor(private readonly em: EntityManager) {
		this.departmentsLoader = new DataLoader<string, BonusPersonDepartmentEntity[]>(
			async (bonusPersonIds: readonly string[]) => {
				// Загружаем все подразделения для всех бонусных лиц одним запросом
				const departments = await this.em.find(BonusPersonDepartmentEntity, {
					bonusPerson: { id: { $in: [...bonusPersonIds] } },
				});

				// Популируем только department, bonusPerson не нужен (используем ID из ключа)
				if (departments.length > 0) {
					await this.em.populate(departments, ['department']);
				}

				// Группируем подразделения по бонусным лицам
				const departmentsByBonusPerson = new Map<string, BonusPersonDepartmentEntity[]>();

				// Инициализируем пустые массивы для всех бонусных лиц
				bonusPersonIds.forEach(bonusPersonId => {
					departmentsByBonusPerson.set(bonusPersonId, []);
				});

				// Заполняем подразделения для каждого бонусного лица
				// Используем FK напрямую из Reference, без загрузки bonusPerson
				departments.forEach(department => {
					// Доступ к .id через Reference не вызывает запрос к БД
					const bonusPersonId = department.bonusPerson.id;
					const existingDepartments = departmentsByBonusPerson.get(bonusPersonId) || [];
					existingDepartments.push(department);
					departmentsByBonusPerson.set(bonusPersonId, existingDepartments);
				});

				// Возвращаем подразделения в том же порядке, что и входные bonusPersonIds
				return bonusPersonIds.map(
					bonusPersonId => departmentsByBonusPerson.get(bonusPersonId) || [],
				);
			},
		);
	}

	/**
	 * Возвращает DataLoader для загрузки подразделений
	 *
	 * @returns DataLoader<string, BonusPersonDepartmentEntity[]>
	 */
	departmentsByBonusPerson(): DataLoader<string, BonusPersonDepartmentEntity[]> {
		return this.departmentsLoader;
	}
}
