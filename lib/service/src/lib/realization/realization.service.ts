import { EntityManager, QBFilterQuery, raw } from '@mikro-orm/postgresql';
import { RealizationEntity } from './realization.entity';
import { Injectable } from '@nestjs/common';
import { RealizationFilterInterface } from './realization.interface';
import { RealizationSummaryFilterInterface } from './realization-summary.interface';
import { GroupBy } from '../enums';
import { PeriodService } from '../utils/period.service';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/core';
import { RealizationProductEntity } from '../realization-product/realization-product.entity';

@Injectable()
export class RealizationService {
	constructor(
		private em: EntityManager,
		private periodService: PeriodService,
		@InjectRepository(RealizationEntity) private repo: EntityRepository<RealizationEntity>,
	) {}

	getRepo() {
		return this.repo;
	}

	createQb() {
		return this.em.createQueryBuilder(RealizationEntity);
	}

	getFilterQuery(filter: RealizationFilterInterface): QBFilterQuery<RealizationEntity> {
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
			q.partner = { id: { $in: filter.departmentIds } };
		}

		// Фильтр по авторам
		if (filter.authorIds) {
			q.authorId = { $in: filter.authorIds };
		}

		// Фильтр по названию документа
		if (filter.docName) {
			q.docName = filter.docName;
		}

		// Фильтр по клиентам
		if (filter.clientIds) {
			q.contractor = q.contractor || {};
			q.contractor.clientContractors = {
				client: { id: { $in: filter.clientIds } },
			};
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

	async filter(filter: RealizationFilterInterface) {
		const qb = this.em.createQueryBuilder(RealizationEntity);
		qb.where(this.getFilterQuery(filter));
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

	async summary(filter: RealizationSummaryFilterInterface) {
		const qb = this.em.createQueryBuilder(RealizationEntity, 'real');

		qb.leftJoin('partner', 'partner')
			.leftJoin('realizationProducts', 'rp')
			.leftJoin('rp.product', 'product')
			.leftJoin('product.brand', 'brand');

		const groupBy = [];

		if (filter?.groupBy) {
			if (filter.groupBy.includes(GroupBy.AUTHOR)) {
				qb.addSelect('real.author_id as authorId');
				groupBy.push('real.author_id');
			}
			if (filter.groupBy.includes(GroupBy.BRAND)) {
				qb.addSelect('brand.id as brandId');
				groupBy.push('brand.id');
			}
			if (filter.groupBy.includes(GroupBy.PRODUCT)) {
				qb.addSelect('product.id as productId');
				groupBy.push('product.id');
			}
			if (filter.groupBy.includes(GroupBy.DEPARTMENT)) {
				qb.addSelect('partner.id as departmentId');
				groupBy.push('partner.id');
			}
			if (filter.groupBy.includes(GroupBy.GROUP)) {
				qb.addSelect('product.product_group_id as groupId');
				groupBy.push('product.product_group_id');
			}
			if (filter.groupBy.includes(GroupBy.DAY)) {
				qb.addSelect(raw(`real.period::date as day`));
				groupBy.push(raw('real.period::date'));
				//.orderBy(raw('0 asc'));
			}
			if (filter.groupBy.includes(GroupBy.MONTH)) {
				qb.addSelect(raw(`date_trunc('month',real.period)::date as month`));
				groupBy.push(raw(`date_trunc('month',real.period)::date`));
				//.orderBy(raw('0 asc'));
			}
			if (filter.groupBy.includes(GroupBy.YEAR)) {
				qb.addSelect(raw(`date_trunc('year',real.period)::date as year`));
				groupBy.push(raw(`date_trunc('year',real.period)::date`));
				//.orderBy(raw('0 asc'));
			}
			if (groupBy.length > 0) {
				qb.groupBy(groupBy);
			}
		}

		qb.where(this.getFilterQuery(filter));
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
		).map((i: any) => ({
			...i,
			...{
				sum: +i.sum,
				costsum: +i.costsum,
				margin: Math.round(+i.margin),
				profit: +i.sum - +i.costsum,
			},
		}));
	}
}
