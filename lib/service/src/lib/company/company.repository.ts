import { EntityRepository } from '@mikro-orm/postgresql';
import { CompanyEntity } from '../entity/company.entity';
import { CompanyFilterInterface } from './company.interface';

/**
 * Company Repository - Репозиторий для работы с компаниями
 *
 * @description Репозиторий для работы с компаниями в базе данных.
 * Содержит методы для фильтрации и поиска компаний.
 * Используется в резолверах и сервисах для доступа к данным.
 */
export class CompanyRepository extends EntityRepository<CompanyEntity> {
	/**
	 * Получение всех компаний
	 *
	 * @returns Promise<CompanyEntity[]> - Массив всех компаний
	 */
	async findAllCompanies(): Promise<CompanyEntity[]> {
		return this.findAll();
	}

	/**
	 * Получение компаний по ID
	 *
	 * @param ids - Массив идентификаторов компаний
	 * @returns Promise<CompanyEntity[]> - Массив найденных компаний
	 */
	async findByIds(ids: number[]): Promise<CompanyEntity[]> {
		return this.find({ id: { $in: ids } });
	}

	/**
	 * Фильтрация компаний по заданным критериям
	 *
	 * @description Метод для фильтрации компаний с использованием различных критериев.
	 * Поддерживает фильтрацию по ID, подразделениям и клиентам.
	 *
	 * @param filter - Объект с критериями фильтрации
	 * @returns Promise<CompanyEntity[]> - Массив отфильтрованных компаний
	 *
	 * @example
	 * ```typescript
	 * // Фильтрация по ID
	 * const companies = await companyRepository.filter({ ids: [1, 2, 3] });
	 *
	 * // Фильтрация по подразделениям
	 * const companies = await companyRepository.filter({ departmentIds: [1, 2] });
	 *
	 * // Комбинированная фильтрация
	 * const companies = await companyRepository.filter({
	 *   ids: [1, 2],
	 *   departmentIds: [3, 4]
	 * });
	 * ```
	 */
	async filter(filter: CompanyFilterInterface): Promise<CompanyEntity[]> {
		const qb = this.createQueryBuilder('c');

		// Фильтр по ID компаний
		if (filter.ids && filter.ids.length > 0) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		// Фильтр по подразделениям (через клиентов)
		if (filter.departmentIds && filter.departmentIds.length > 0) {
			qb.leftJoin('c.client', 'cl').andWhere('cl.departmentId IN (?)', [
				filter.departmentIds,
			]);
		}

		// Фильтр по клиентам
		if (filter.clientIds && filter.clientIds.length > 0) {
			qb.leftJoin('c.client', 'cl').andWhere('cl.id IN (?)', [filter.clientIds]);
		}

		return await qb.getResult();
	}
}
