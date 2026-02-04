import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { CompanyEntity, CompanyRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Company DataLoader - DataLoader для батчинга запросов компаний
 *
 * @description DataLoader для оптимизации запросов к базе данных через батчинг.
 * Вместо N отдельных запросов для каждой компании, группирует их в один запрос.
 * Используется в ResolveField методах резолверов для эффективного разрешения связей.
 *
 * Принципы работы:
 * - Собирает несколько запросов в один батч
 * - Выполняет один SQL запрос вместо N запросов
 * - Возвращает результаты в том же порядке, что и запросы
 * - Используется для разрешения связей в GraphQL через ResolveField
 */
@Injectable({ scope: Scope.REQUEST })
export class CompanyDataLoader {
	private companyLoader: DataLoader<number, CompanyEntity | null>;

	constructor(
		private em: EntityManager,
		private companyRepository: CompanyRepository,
	) {
		this.companyLoader = new DataLoader<number, CompanyEntity | null>(
			async (companyIds: readonly number[]): Promise<(CompanyEntity | null)[]> => {
				// ✅ Используем репозиторий для загрузки компаний
				const companies = await this.companyRepository.findByIds([...companyIds]);

				const companyMap = new Map(companies.map(company => [company.id, company]));

				return companyIds.map(id => companyMap.get(id) || null);
			},
		);
	}

	/**
	 * Получение DataLoader для компаний
	 *
	 * @returns DataLoader для загрузки компаний по ID
	 */
	company() {
		return this.companyLoader;
	}
}
