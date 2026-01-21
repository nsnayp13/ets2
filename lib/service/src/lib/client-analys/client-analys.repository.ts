import { EntityRepository } from '@mikro-orm/postgresql';
import { ClientAnalysEntity } from './client-analys.entity';
import { ClientAnalysFilterType } from './client-analys.types';

/**
 * ClientAnalys Repository - Репозиторий для работы с ClientAnalysEntity
 *
 * @description Отвечает за поиск entity и возвращает чистые Entity БЕЗ связей.
 * Следует архитектурным принципам:
 * - Метод filter() принимает ClientAnalysFilterType
 * - Возвращает Entity[] БЕЗ populate
 * - Контекст вызова (Service/DataLoader) решает, какие связи популировать
 */
export class ClientAnalysRepository extends EntityRepository<ClientAnalysEntity> {
	/**
	 * Фильтрация анализов клиентов
	 *
	 * @description Возвращает чистые Entity БЕЗ связей.
	 * Populate делается в контексте вызова (Service, DataLoader, Resolver).
	 *
	 * @param filter - ClientAnalysFilterType с опциональными полями для фильтрации
	 * @returns Promise<ClientAnalysEntity[]> - Массив Entity БЕЗ populate связей
	 */
	async filter(filter?: ClientAnalysFilterType): Promise<ClientAnalysEntity[]> {
		const qb = this.createQueryBuilder('client_analys');

		// Фильтр по ID анализов
		if (filter?.ids?.length) {
			qb.andWhere({ id: { $in: filter.ids } });
		}

		// Фильтр по клиентам
		if (filter?.clientIds?.length) {
			qb.andWhere({ client: { id: { $in: filter.clientIds } } });
		}

		// Фильтр по статусу
		if (filter?.status) {
			qb.andWhere({ status: filter.status });
		}

		// Сортировка по дате создания (новые сначала)
		qb.orderBy({ createdAt: 'DESC' });

		// ✅ Возвращаем Entity БЕЗ populate
		return qb.getResultList();
	}

	/**
	 * Поиск анализа по ID
	 *
	 * @param id - ID анализа
	 * @returns Promise<ClientAnalysEntity | null> - Найденный анализ или null
	 */
	async findById(id: number): Promise<ClientAnalysEntity | null> {
		return this.findOne({ id });
	}

	/**
	 * Поиск анализов по клиенту
	 *
	 * @param clientId - ID клиента
	 * @returns Promise<ClientAnalysEntity[]> - Список анализов
	 */
	async findByClient(clientId: number): Promise<ClientAnalysEntity[]> {
		return this.find({ client: { id: clientId } }, { orderBy: { createdAt: 'DESC' } });
	}
}
