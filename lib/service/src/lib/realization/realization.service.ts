import { EntityManager, QBFilterQuery, raw, QueryBuilder } from '@mikro-orm/postgresql';
import { RealizationEntity, REALIZATION_SUMMARY_DOCUMENT_TYPE_IDS } from './realization.entity';
import { Injectable } from '@nestjs/common';
import { RealizationFilterType } from './realization-filter.type';
import { RealizationSummaryFilterType } from './realization-summary-filter.type';
import { GroupBy } from '@ets/types/ts';
import { PeriodService } from '../utils/period.service';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/core';
import { RealizationProductEntity } from '../realization-product/realization-product.entity';
import { UserRepository } from '../user/user.repository';
import { ClientRepository } from '../client/client.repository';

@Injectable()
export class RealizationService {
	constructor(
		private em: EntityManager,
		private periodService: PeriodService,
		@InjectRepository(RealizationEntity) private repo: EntityRepository<RealizationEntity>,
		private userRepo: UserRepository,
		private clientRepo: ClientRepository,
	) {}

	getRepo() {
		return this.repo;
	}

	createQb() {
		return this.em.createQueryBuilder(RealizationEntity);
	}

	getFilterQuery(filter: RealizationFilterType): QBFilterQuery<RealizationEntity> {
		const q: QBFilterQuery<RealizationEntity> = {};

		// Фильтр по ID
		if (filter.id) {
			q.id = filter.id;
		}

		// Создаем объект для фильтров по продуктам
		const productFilters: any = {};

		if (filter.productIds) {
			productFilters.id = { $in: filter.productIds };
		}

		if (filter.brandIds) {
			productFilters.brand = { id: { $in: filter.brandIds } };
		}

		if (filter.groupIds) {
			productFilters.groupId = { $in: filter.groupIds };
		}

		// Если есть фильтры по продуктам, добавляем их в запрос
		if (Object.keys(productFilters).length > 0) {
			q.realizationProducts = { product: productFilters };
		}

		// Фильтр по подразделениям
		if (filter.departmentIds) {
			q.department = { id: { $in: filter.departmentIds } };
		}

		// Фильтр по авторам
		if (filter.authorIds) {
			q.author = { id: { $in: filter.authorIds } };
		}

		// Фильтр по секциям
		if (filter.sectionIds) {
			q.author = q.author || {};
			q.author.section = { id: { $in: filter.sectionIds } };
		}

		// Фильтр по названию документа
		if (filter.docName) {
			q.docName = filter.docName;
		}

		// Фильтр по клиентам
		if (filter.clientIds) {
			q.client = { id: { $in: filter.clientIds } };
		}

		//TODO фильтр перезаписывается, что неверно

		// Фильтр исключения контрагентов
		if (filter.excludeContractorIds && filter.excludeContractorIds.length > 0) {
			q.contractor = q.contractor || {};
			q.contractor.id = { $nin: filter.excludeContractorIds };
		}

		// Фильтр исключения компаний
		if (filter.excludeCompanyIds && filter.excludeCompanyIds.length > 0) {
			q.contractor = {
				clientContractors: {
					client: {
						company: {
							id: { $nin: filter.excludeCompanyIds },
						},
					},
				},
			};
		}

		if (filter.period) {
			if (filter.onlyWorkDays) {
				// Получаем массив рабочих дней за период
				const workDays = this.periodService.getWorkDays(filter.period[0], filter.period[1]);

				// Создаем условия для каждого рабочего дня с диапазонами времени
				if (workDays.length > 0) {
					q.$or = workDays.map(date => {
						const start = new Date(
							date.getFullYear(),
							date.getMonth(),
							date.getDate(),
							0,
							0,
							0,
							0,
						);
						const end = new Date(
							date.getFullYear(),
							date.getMonth(),
							date.getDate() + 1,
							0,
							0,
							0,
							0,
						);
						return { period: { $gte: start, $lt: end } };
					});
				}
			} else {
				q.period = { $gte: filter.period[0], $lte: filter.period[1] };
			}
		}

		return q;
	}

	/**
	 * Применяет фильтры к QueryBuilder с правильной обработкой excludeCompanyIds
	 *
	 * ПРОБЛЕМА: При использовании excludeCompanyIds происходит join через таблицы связей:
	 * RealizationEntity → ContractorEntity → ClientContractorEntity → ClientEntity → CompanyEntity
	 * Если у компании несколько контрагентов, одна реализация может появиться в результате несколько раз
	 *
	 * РЕШЕНИЕ: Используем EXISTS подзапрос вместо join'ов для исключения компаний.
	 * Это гарантирует, что каждая реализация появится в результате только один раз.
	 *
	 * АЛЬТЕРНАТИВЫ:
	 * 1. EXISTS подзапрос (текущее решение) - быстрое и эффективное
	 * 2. QueryBuilder подзапрос с NOT IN - более "MikroORM-way", но может быть медленнее
	 * 3. DISTINCT - может скрыть проблему, но не решает её на уровне запроса
	 */
	private applyFiltersWithExcludeCompany(
		qb: QueryBuilder<RealizationEntity>,
		filter: RealizationFilterType,
	) {
		// Создаем копию фильтра без excludeCompanyIds для базовых фильтров
		const baseFilter = { ...filter };
		delete baseFilter.excludeCompanyIds;

		// Применяем базовые фильтры
		const baseQuery = this.getFilterQuery(baseFilter);
		qb.where(baseQuery);

		// Если есть excludeCompanyIds, добавляем подзапрос для исключения
		if (filter.excludeCompanyIds && filter.excludeCompanyIds.length > 0) {
			// Решение 1: Используем EXISTS подзапрос с raw SQL (быстрое решение)
			qb.andWhere(
				raw(
					`NOT EXISTS (
					SELECT 1 FROM cstmr.company_department_contractor cc
					JOIN cstmr.company_department cd ON cc.company_department_id = cd.id
					JOIN cstmr.company c ON cd.company_id = c.id
					WHERE cc.contractor_id = real.contractor_id
					AND c.id IN (${filter.excludeCompanyIds.map(() => '?').join(',')})
				)`,
					filter.excludeCompanyIds,
				),
			);

			// Альтернативное решение 2: Используем QueryBuilder подзапрос (более "MikroORM-way")
			// const excludeSubQuery = this.em.createQueryBuilder(RealizationEntity, 'exclude_real')
			// 	.select('exclude_real.id')
			// 	.leftJoin('exclude_real.contractor', 'exclude_contractor')
			// 	.leftJoin('exclude_contractor.clientContractors', 'exclude_cc')
			// 	.leftJoin('exclude_cc.client', 'exclude_client')
			// 	.leftJoin('exclude_client.company', 'exclude_company')
			// 	.where('exclude_company.id IN (?)', [filter.excludeCompanyIds]);
			// qb.andWhere('real.id NOT IN (?)', [excludeSubQuery]);
		}
	}

	async filter(filter: RealizationFilterType) {
		// Если передан periodType — разрешаем в [Date, Date] через PeriodService.toDate (приоритет над period)
		let effectiveFilter: RealizationFilterType = { ...filter };
		if (filter.periodType != null) {
			effectiveFilter = {
				...effectiveFilter,
				period: this.periodService.toDate(filter.periodType),
				periodType: undefined,
			};
		}

		const qb = this.em.createQueryBuilder(RealizationEntity, 'real');

		// Если есть excludeCompanyIds, используем специальный метод
		if (effectiveFilter.excludeCompanyIds && effectiveFilter.excludeCompanyIds.length > 0) {
			this.applyFiltersWithExcludeCompany(qb, effectiveFilter);
		} else {
			qb.where(this.getFilterQuery(effectiveFilter));
		}

		qb.orderBy({ period: 'DESC' });

		return await qb.getResult();
	}

	/**
	 * Находит реализацию по названию документа
	 */
	async findByDocName(docName: string): Promise<RealizationEntity | null> {
		return this.em.findOne(RealizationEntity, {
			docName: { $like: '%' + docName + '%' },
			period: { $gte: new Date(new Date().getFullYear(), 0, 1, 0, 0) },
		});
	}

	/**
	 * Находит реализацию по ID
	 */
	async findByFilter(id: number): Promise<RealizationEntity | null> {
		return this.em.findOne(RealizationEntity, { id });
	}

	/**
	 * Проверяет, содержит ли реализация сувениры (товары с нулевой суммой)
	 */
	async hasSouvenirs(realization: RealizationEntity): Promise<boolean> {
		const products = await this.em.find(RealizationProductEntity, {
			realization: realization.id,
		});
		return products.some(product => +product.sum === 0);
	}

	/**
	 * Получает все продукты реализации с загрузкой связанных данных
	 */
	async getRealizationProducts(realization: RealizationEntity) {
		return this.em.find(
			RealizationProductEntity,
			{ realization: realization.id },
			{
				populate: ['product.brand'],
			},
		);
	}

	async summary(filter: RealizationSummaryFilterType) {
		// Если передан periodType — разрешаем в [Date, Date] через PeriodService.toDate (приоритет над period)
		let effectiveFilter: RealizationSummaryFilterType = { ...filter };
		if (filter.periodType != null) {
			effectiveFilter = {
				...effectiveFilter,
				period: this.periodService.toDate(filter.periodType),
				periodType: undefined,
			};
		}

		// Если передан userFilter — находим id пользователей и подставляем в authorIds (переиспользование логики UserRepository.filter)
		let appliedUserFilter = false;
		if (effectiveFilter.userFilter) {
			appliedUserFilter = true;
			const users = await this.userRepo.filter(effectiveFilter.userFilter);
			const userIds = users.map(u => u.id);
			const { userFilter: _, ...rest } = effectiveFilter;
			effectiveFilter = {
				...rest,
				authorIds:
					effectiveFilter.authorIds && effectiveFilter.authorIds.length > 0
						? effectiveFilter.authorIds.filter(id => userIds.includes(id))
						: userIds,
			};
		}

		// Если передан clientFilter — находим id клиентов и подставляем в clientIds (переиспользование логики ClientRepository.filter)
		let appliedClientFilter = false;
		if (effectiveFilter.clientFilter) {
			appliedClientFilter = true;
			const clients = await this.clientRepo.filter(effectiveFilter.clientFilter);
			const clientIds = clients.map(c => c.id);
			const { clientFilter: __, ...rest } = effectiveFilter;
			effectiveFilter = {
				...rest,
				clientIds:
					effectiveFilter.clientIds && effectiveFilter.clientIds.length > 0
						? effectiveFilter.clientIds.filter(id => clientIds.includes(id))
						: clientIds,
			};
		}

		const qb = this.em.createQueryBuilder(RealizationEntity, 'real');

		qb.leftJoin('real.department', 'department')
			.leftJoin('real.author', 'author')
			.leftJoin('author.section', 'section')
			.leftJoin('real.client', 'client')
			.leftJoin('real.realizationProducts', 'rp')
			.leftJoin('rp.product', 'product')
			.leftJoin('product.brand', 'brand');

		// Сводка: реализация и заказ-наряд (`public.document_type`)
		const summaryDocTypePlaceholders = REALIZATION_SUMMARY_DOCUMENT_TYPE_IDS.map(() => '?').join(', ');
		qb.andWhere(`real.document_type_id IN (${summaryDocTypePlaceholders})`, [
			...REALIZATION_SUMMARY_DOCUMENT_TYPE_IDS,
		]);

		const groupBy = [];

		if (effectiveFilter?.groupBy) {
			if (effectiveFilter.groupBy.includes(GroupBy.AUTHOR)) {
				qb.addSelect('author.id as authorId');
				groupBy.push('author.id');
			}
			if (effectiveFilter.groupBy.includes(GroupBy.BRAND)) {
				qb.addSelect('brand.id as brandId');
				groupBy.push('brand.id');
			}
			if (effectiveFilter.groupBy.includes(GroupBy.PRODUCT)) {
				qb.addSelect('product.id as productId');
				groupBy.push('product.id');
			}
			if (effectiveFilter.groupBy.includes(GroupBy.DEPARTMENT)) {
				qb.addSelect('department.id as departmentId');
				groupBy.push('department.id');
			}
			if (effectiveFilter.groupBy.includes(GroupBy.SECTION)) {
				qb.addSelect('section.id as sectionId');
				groupBy.push('section.id');
			}
			if (effectiveFilter.groupBy.includes(GroupBy.CLIENT)) {
				qb.addSelect('client.id as clientId');
				groupBy.push('client.id');
			}
			if (effectiveFilter.groupBy.includes(GroupBy.GROUP)) {
				qb.addSelect('product.product_group_id as groupId');
				groupBy.push('product.product_group_id');
			}
			if (effectiveFilter.groupBy.includes(GroupBy.DAY)) {
				qb.addSelect(raw(`real.period::date as day`));
				groupBy.push(raw('real.period::date'));
				//.orderBy(raw('0 asc'));
			}
			if (effectiveFilter.groupBy.includes(GroupBy.MONTH)) {
				qb.addSelect(raw(`date_trunc('month',real.period)::date as month`));
				groupBy.push(raw(`date_trunc('month',real.period)::date`));
				//.orderBy(raw('0 asc'));
			}
			if (effectiveFilter.groupBy.includes(GroupBy.YEAR)) {
				qb.addSelect(raw(`date_trunc('year',real.period)::date as year`));
				groupBy.push(raw(`date_trunc('year',real.period)::date`));
				//.orderBy(raw('0 asc'));
			}
			if (groupBy.length > 0) {
				qb.groupBy(groupBy);
			}
		}

		// Применяем фильтры напрямую через QueryBuilder для корректной работы с join'ами
		// Фильтр по clientIds применяем напрямую через join'нутую таблицу
		if (effectiveFilter.clientIds && effectiveFilter.clientIds.length > 0) {
			qb.andWhere('client.id IN (?)', [effectiveFilter.clientIds]);
		} else if (appliedClientFilter && (!effectiveFilter.clientIds || effectiveFilter.clientIds.length === 0)) {
			// clientFilter был передан и вернул 0 клиентов — не возвращаем ни одной строки
			qb.andWhere(raw('1 = 0'));
		}

		// Фильтр по period
		if (effectiveFilter.period) {
			if (effectiveFilter.onlyWorkDays) {
				// Получаем массив рабочих дней за период
				const workDays = this.periodService.getWorkDays(effectiveFilter.period[0], effectiveFilter.period[1]);
				if (workDays.length > 0) {
					const orConditions = workDays.map(date => {
						const start = new Date(
							date.getFullYear(),
							date.getMonth(),
							date.getDate(),
							0,
							0,
							0,
							0,
						);
						const end = new Date(
							date.getFullYear(),
							date.getMonth(),
							date.getDate() + 1,
							0,
							0,
							0,
							0,
						);
						return raw(`(real.period >= ? AND real.period < ?)`, [start, end]);
					});
					qb.andWhere(raw(`(${orConditions.map(() => '?').join(' OR ')})`, orConditions));
				}
			} else {
				qb.andWhere('real.period >= ? AND real.period <= ?', [
					effectiveFilter.period[0],
					effectiveFilter.period[1],
				]);
			}
		}

		// Фильтр по brandIds
		if (effectiveFilter.brandIds && effectiveFilter.brandIds.length > 0) {
			qb.andWhere('brand.id IN (?)', [effectiveFilter.brandIds]);
		}

		// Фильтр по departmentIds
		if (effectiveFilter.departmentIds && effectiveFilter.departmentIds.length > 0) {
			qb.andWhere('department.id IN (?)', [effectiveFilter.departmentIds]);
		}

		// Фильтр по authorIds (в т.ч. подставленные из userFilter)
		if (effectiveFilter.authorIds && effectiveFilter.authorIds.length > 0) {
			qb.andWhere('author.id IN (?)', [effectiveFilter.authorIds]);
		} else if (appliedUserFilter && effectiveFilter.authorIds?.length === 0) {
			// userFilter был передан и вернул 0 пользователей — не возвращаем ни одной строки
			qb.andWhere(raw('1 = 0'));
		}

		// Фильтр по sectionIds
		if (effectiveFilter.sectionIds && effectiveFilter.sectionIds.length > 0) {
			qb.andWhere('section.id IN (?)', [effectiveFilter.sectionIds]);
		}

		// Фильтр по productIds
		if (effectiveFilter.productIds && effectiveFilter.productIds.length > 0) {
			qb.andWhere('product.id IN (?)', [effectiveFilter.productIds]);
		}

		// Фильтр по groupIds
		if (effectiveFilter.groupIds && effectiveFilter.groupIds.length > 0) {
			qb.andWhere('product.product_group_id IN (?)', [effectiveFilter.groupIds]);
		}

		// Фильтр исключения контрагентов
		if (effectiveFilter.excludeContractorIds && effectiveFilter.excludeContractorIds.length > 0) {
			qb.andWhere('real.contractor_id NOT IN (?)', [effectiveFilter.excludeContractorIds]);
		}

		// Фильтр исключения компаний (через подзапрос)
		if (effectiveFilter.excludeCompanyIds && effectiveFilter.excludeCompanyIds.length > 0) {
			qb.andWhere(
				raw(
					`NOT EXISTS (
					SELECT 1 FROM cstmr.company_department_contractor cc
					JOIN cstmr.company_department cd ON cc.company_department_id = cd.id
					JOIN cstmr.company c ON cd.company_id = c.id
					WHERE cc.contractor_id = real.contractor_id
					AND c.id IN (${effectiveFilter.excludeCompanyIds.map(() => '?').join(',')})
				)`,
					effectiveFilter.excludeCompanyIds,
				),
			);
		}

		// Фильтр по минимальной/максимальной сумме (HAVING — после группировки; без groupBy одна строка = одна группа)
		// Передаём строку и params: having(raw()) MikroORM интерпретирует как поля сущности (real.sql, real.params)
		const { minSum, maxSum } = effectiveFilter;
		if (minSum != null && minSum > 0 && maxSum != null) {
			qb.having('sum(rp.sum::int) >= ? AND sum(rp.sum::int) <= ?', [minSum, maxSum]);
		} else if (minSum != null && minSum > 0) {
			qb.having('sum(rp.sum::int) >= ?', [minSum]);
		} else if (maxSum != null) {
			qb.having('sum(rp.sum::int) <= ?', [maxSum]);
		}

		return (
			await qb
				.addSelect(raw('sum(rp.sum::int)'))
				.addSelect(raw('sum(rp.cost_sum::int) as costsum'))
				.addSelect(
					raw(
						'((sum(rp.sum::float) - sum(rp.cost_sum::float))/sum(rp.cost_sum::float)*100) as margin',
					),
				)
				.execute()
		).map((i: any) => {
			const result: any = {
				...i,
				sum: +i.sum,
				costsum: +i.costsum,
				margin: Math.round(+i.margin),
				profit: +i.sum - +i.costsum,
			};

			// Преобразуем ID поля в числа для корректной работы ResolveField
			if (i.authorId != null) result.authorId = +i.authorId;
			if (i.brandId != null) result.brandId = +i.brandId;
			if (i.productId != null) result.productId = +i.productId;
			if (i.departmentId != null) result.departmentId = +i.departmentId;
			if (i.sectionId != null) result.sectionId = +i.sectionId;
			if (i.clientId != null) result.clientId = +i.clientId;
			if (i.groupId != null) result.groupId = +i.groupId;

			return result;
		});
	}

	/**
	 * Тестовый метод для проверки корректности работы excludeCompanyIds
	 * Возвращает количество уникальных реализаций до и после применения фильтра
	 */
	async testExcludeCompanyFilter(excludeCompanyIds: number[]): Promise<{
		withoutFilter: number;
		withFilter: number;
		duplicatesRemoved: boolean;
	}> {
		// Получаем все реализации без фильтра
		const allRealizations = await this.em.find(RealizationEntity, {});
		const withoutFilter = allRealizations.length;

		// Получаем реализации с фильтром excludeCompanyIds
		const filter: RealizationFilterType = { excludeCompanyIds };
		const filteredRealizations = await this.filter(filter);
		const withFilter = filteredRealizations.length;

		// Проверяем, что нет дубликатов по ID
		const uniqueIds = new Set(filteredRealizations.map(r => r.id));
		const duplicatesRemoved = uniqueIds.size === filteredRealizations.length;

		return {
			withoutFilter,
			withFilter,
			duplicatesRemoved,
		};
	}
}
