import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository, raw } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { LoyaltyEntity } from './loyalty.entity';
import { LoyaltyBrandRateEntity } from './brand-rate/loyalty-brand-rate.entity';
import { LoyaltyProductParamEntity } from './product/loyalty-product-param.entity';
import { LoyaltyProductOfferEntity } from './product/loyalty-product-offer.entity';
import { LoyaltyRealizationEntity } from './realization/loyalty-realization.entity';
import { DepartmentEntity } from '../department/department.entity';
import { AccountEntity } from '../account/account.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { LoyaltyReportStatInterface } from './loyalty.interface';
import { BonusPersonEntity } from '../bonus/bonus-person.entity';
import { LoyaltyProductOrderEntity } from './product/loyalty-product-order.entity';
import { LoyaltyProductEntity } from './product/loyalty-product.entity';
import { DepartmentMapEntity } from '../department/department-map/department-map.entity';
import { LoyaltyOrderStatFlatInterface } from './loyalty.interface';
import { ItemEntity } from '../item/item.entity';
import { CompanyEntity } from '../entity/company.entity';
import { FileEntity } from '../file/file.entity';
import { LoyaltyCreateType, LoyaltyUpdateType, LoyaltyID } from './loyalty.types';
import { LoyaltyRepository } from './loyalty.repository';

@Injectable()
export class LoyaltyService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(LoyaltyEntity) private loyaltyRepo: EntityRepository<LoyaltyEntity>,
		@InjectRepository(LoyaltyBrandRateEntity)
		private loyaltyBrandRateRepo: EntityRepository<LoyaltyBrandRateEntity>,
		private readonly loyaltyRepository: LoyaltyRepository,
	) {}

	async findLoyaltyOrder(orderId: number): Promise<LoyaltyProductOrderEntity[]> {
		return this.em.find(
			LoyaltyProductOrderEntity,
			{ order: { id: orderId } },
			{
				populate: [
					'loyaltyProductParam.product.brand',
					'loyaltyProductParam.product.product1c',
				],
			},
		);
	}

	/**
	 * Проверяет наличие активной программы лояльности для компании клиента
	 */
	async getActiveLoyalty(account: AccountEntity): Promise<LoyaltyEntity | null> {
		const accountWithCompany = await this.em.findOne(AccountEntity, account.id, {
			populate: ['clientAccount.client.company'],
		});

		if (!accountWithCompany?.client?.company) {
			return null;
		}

		return this.loyaltyRepo.findOne({
			company: accountWithCompany.client.company,
			enabled: true,
		});
	}

	/**
	 * Получает ставки бонусных баллов для брендов в рамках программы лояльности
	 */
	async getBrandRates(loyalty: LoyaltyEntity): Promise<LoyaltyBrandRateEntity[]> {
		return this.loyaltyBrandRateRepo.find({ loyalty }, { populate: ['brand'] });
	}

	/**
	 * Рассчитывает количество бонусных баллов для товара
	 * @param price - Рассчитанная цена товара
	 * @param brand - Бренд товара
	 * @param loyalty - Программа лояльности
	 * @param brandRates - Ставки для брендов (баллов за 1000 рублей)
	 * @returns Количество бонусных баллов или undefined, если программа неактивна или нет ставки для бренда
	 */
	calculateLoyaltyScope(
		price: number,
		brand: BrandEntity,
		loyalty: LoyaltyEntity | null,
		brandRates: LoyaltyBrandRateEntity[],
	): number | undefined {
		if (!loyalty) {
			return undefined;
		}

		const brandRate = brandRates.find(rate => rate.brand.id === brand.id);
		if (!brandRate) {
			return undefined;
		}

		return Math.round((price / 1000) * brandRate.rate);
	}

	/**
	 * Получает информацию о программе лояльности и ставках для брендов
	 */
	async getLoyaltyInfo(account: AccountEntity): Promise<{
		loyalty: LoyaltyEntity | null;
		brandRates: LoyaltyBrandRateEntity[];
	}> {
		const loyalty = await this.getActiveLoyalty(account);
		const brandRates = loyalty ? await this.getBrandRates(loyalty) : [];

		return {
			loyalty,
			brandRates,
		};
	}

	/**
	 * Получает бонусного человека по фильтру
	 */
	async getBonusPesonByFilter(filter: {
		realizationId?: number;
		id?: number;
	}): Promise<BonusPersonEntity | null> {
		const { realizationId, id } = filter;

		if (id) {
			return this.em.findOne(BonusPersonEntity, { id });
		}

		if (realizationId) {
			return this.em.findOne(BonusPersonEntity, {
				contactPerson: {
					clientContact: {
						client: {
							clientContractors: {
								contractor: {
									realizations: { id: realizationId },
								},
							},
						},
					},
				},
			});
		}

		return null;
	}

	/**
	 * Получает программу лояльности по фильтру
	 */
	async getLoyaltyByFilter(filter: {
		id?: number;
		realizationId?: number;
	}): Promise<LoyaltyEntity | null> {
		const { id, realizationId } = filter;

		if (id) {
			return this.em.findOne(LoyaltyEntity, { id });
		}

		if (realizationId) {
			return this.em.findOne(LoyaltyEntity, {
				company: {
					client: {
						clientContractors: {
							contractor: {
								realizations: { id: realizationId },
							},
						},
					},
				},
			});
		}

		return null;
	}

	/**
	 * Получает статистику заказов лояльности
	 */
	async loyaltyReportOrderStat(periodFilter: {
		period: [Date, Date];
	}): Promise<LoyaltyOrderStatFlatInterface[]> {
		type LoyaltyOrderRow = {
			lpo_id: number;
			lpo_price: number;
			lpo_qty: number | null;
			lpp_id: string;
			lpp_param_value: string;
			lp_name: string;
			lp_price: number;
			lp_basket_program_min_sum: number | null;
			o_id: number;
			o_date_create: Date;
			company_id: number | null;
			company_name: string | null;
			responsible_id: number | null;
			department_id: number | null;
		};

		const loyaltyOrders = await this.em
			.createQueryBuilder(LoyaltyProductOrderEntity, 'lpo')
			.select([
				'lpo.id as lpo_id',
				'lpo.price as lpo_price',
				'lpo.qty as lpo_qty',
				'lpp.id as lpp_id',
				'lpp.param_value as lpp_param_value',
				'lp.name as lp_name',
				'lp.price as lp_price',
				'lp.basket_program_min_sum as lp_basket_program_min_sum',
				'o.id as o_id',
				'o.dc as o_date_create',
				'company.id as company_id',
				'company.name as company_name',
				'responsible.id as responsible_id',
				'department.id as department_id',
			])
			.leftJoin('lpo.loyaltyProductParam', 'lpp')
			.leftJoin('lpp.loyaltyProduct', 'lp')
			.leftJoin('lpo.order', 'o')
			.leftJoin('o.account', 'account')
			.leftJoin('account.clientAccount', 'clientAccount')
			.leftJoin('clientAccount.client', 'client')
			.leftJoin('client.company', 'company')
			.leftJoin('client.responsible', 'responsible')
			.leftJoin('client.department', 'department')
			.where({
				'o.dateCreate': {
					$gte: periodFilter.period[0],
					$lte: periodFilter.period[1],
				},
			})
			.orderBy({ 'o.id': 'DESC' })
			.execute<LoyaltyOrderRow[]>();

		// Получаем суммы Wirksam для заказов
		const orderIds = [...new Set(loyaltyOrders.map(lo => lo.o_id))];
		const orderWirksamSums = await this.em
			.createQueryBuilder(ItemEntity, 'oi')
			.select(['oi.order_id as order_id', raw('SUM(oi.price * oi.qty) as sum_wirksam')])
			.leftJoin('oi.offer', 'offer')
			.leftJoin('offer.product', 'product')
			.leftJoin('product.brand', 'brand')
			.where({
				'oi.order': { $in: orderIds },
				'brand.id': 344903,
			})
			.groupBy(['oi.order_id'])
			.execute<{ order: number; sum_wirksam: string }[]>();

		// Индексируем суммы для быстрого доступа
		const wirksamByOrderId = new Map<string, number>();
		for (const item of orderWirksamSums) {
			if (item.order) {
				wirksamByOrderId.set(item.order.toString(), +item.sum_wirksam);
			}
		}

		return loyaltyOrders.map(lo => {
			const sumWirksam = wirksamByOrderId.get(lo.o_id?.toString()) || 0;
			return {
				id: lo.lpo_id,
				price: lo.lpo_price,
				currentPrice: lo.lp_price,
				qty: lo.lpo_qty ?? 0,
				type: lo.lpo_price > 0 ? 1 : 2,
				companyId: lo.company_id ?? null,
				responsibleId: lo.responsible_id ?? null,
				departmentId: lo.department_id ?? null,
				orderId: lo.o_id,
				orderDateCreate: new Date(lo.o_date_create),
				orderSumWirksam: sumWirksam,
				basketProgramMinSum: lo.lp_basket_program_min_sum ?? null,
				loyaltyProductParamId: lo.lpp_id,
			};
		});
	}

	/**
	 * Получает статистику по остаткам и заказам сувенирки за последние полгода
	 */
	async getReportStat(): Promise<LoyaltyReportStatInterface[]> {
		const MONTHS_NUM = 6;
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth() - MONTHS_NUM + 1, 1, 0, 0, 0);

		// bulk-загрузка всех департаментов
		const departments = await this.em.find(DepartmentEntity, {});

		// bulk-загрузка всех LoyaltyProductParam с нужными связями
		const lProductsParams = await this.em.find(
			LoyaltyProductParamEntity,
			{},
			{
				populate: ['loyaltyProduct', 'product.brand'],
			},
		);

		// bulk-загрузка всех LoyaltyProductOffer для всех продуктов
		const allProductIds = lProductsParams.map(p => p.product.id);
		const allOffers = await this.em.find(
			LoyaltyProductOfferEntity,
			{ product: allProductIds },
			{ populate: ['department'] },
		);

		// bulk-загрузка всех LoyaltyRealization для всех продуктов
		const allRealizations = await this.em.find(
			LoyaltyRealizationEntity,
			{ product: allProductIds, realization: { period: { $gte: startDate } } },
			{ populate: ['realization.department'] },
		);

		// Индексируем офферы и реализации для быстрого доступа
		const offersByProduct = new Map<string, LoyaltyProductOfferEntity[]>();
		for (const offer of allOffers) {
			const key = String(offer.product.id);
			const productOffers = offersByProduct.get(key) ?? [];
			productOffers.push(offer);
			offersByProduct.set(key, productOffers);
		}

		const realizationsByProduct = new Map<string, LoyaltyRealizationEntity[]>();
		for (const real of allRealizations) {
			const key = String(real.product.id);
			const productReals = realizationsByProduct.get(key) ?? [];
			productReals.push(real);
			realizationsByProduct.set(key, productReals);
		}

		const data: LoyaltyReportStatInterface[] = [];

		for (const lProductsParam of lProductsParams) {
			const lProduct = lProductsParam.loyaltyProduct;
			const product = lProductsParam.product;
			const lOffers = offersByProduct.get(String(product.id)) || [];
			const lRealizations = realizationsByProduct.get(String(product.id)) || [];

			for (const department of departments) {
				const lOffer = lOffers.find(o => o.department.id === department.id);

				const stat: any = {
					month1: 0,
					month2: 0,
					month3: 0,
					month4: 0,
					month5: 0,
					month6: 0,
				};
				const statRealIds: any = {
					month1: [],
					month2: [],
					month3: [],
					month4: [],
					month5: [],
					month6: [],
				};
				for (let i = 0; i < MONTHS_NUM; i++) {
					const startMonth = new Date(
						startDate.getFullYear(),
						startDate.getMonth() + i,
						1,
					);
					const reals = lRealizations.filter(lr => {
						const realization = lr.realization;
						const period =
							realization.period instanceof Date
								? realization.period
								: new Date(realization.period);
						return (
							period.getFullYear() === startMonth.getFullYear() &&
							period.getMonth() === startMonth.getMonth() &&
							realization.department?.id === department.id
						);
					});
					stat['month' + (i + 1)] = reals.reduce((acc, lr) => acc + (lr.qty ?? 0), 0);
					statRealIds['month' + (i + 1)] = reals.map(lr => lr.realization.id);
				}

				data.push({
					id: `${lProduct.id}_${product.id}_${department.id}`,
					loayltyProductId: lProduct.id,
					department_id: department.id,
					rest: lOffer?.qty ?? 0,
					qtyReserve: lOffer?.qtyReserve ?? 0,
					qtyTransit: (lOffer?.qtyTransit ?? 0) + (lOffer?.qtyReserveTransit ?? 0),
					qtyReserveTransit: lOffer?.qtyReserveTransit ?? 0,
					name: lProduct.name,
					param: lProductsParam.paramValue as string,
					selfmade: lProduct.selfmade,
					stat,
					enabled: lProduct.enabled,
					price: lProduct.price,
					priceWirksam: lProduct.basketProgramMinSum,
					statRealIds,
					article: product.oem,
					brand: product.brand.code,
				});
			}
		}
		return data;
	}

	/**
	 * Получает продукты Wirksam для клиента
	 */
	async productWirksam(account: AccountEntity): Promise<any[]> {
		const department = account.client?.department ?? account.branch;
		if (!department) {
			throw new Error('no department found for account');
		}

		const departmentMap = await this.em.find(
			DepartmentMapEntity,
			{},
			{ populate: ['from', 'to'] },
		);

		const srokFromMoscow = departmentMap.find(
			d => d.from.id === 1 && d.to.id === department.id,
		)?.srok;

		const products = await this.em
			.createQueryBuilder(LoyaltyProductEntity)
			.leftJoinAndSelect('images', 'images')
			.leftJoinAndSelect('loyaltyProductParams', 'loyaltyProductParams')
			.leftJoinAndSelect('loyaltyProductParams.product', 'product')
			.leftJoinAndSelect('product.loyaltyOffers', 'offers')
			.leftJoinAndSelect('offers.department', 'department')
			.leftJoinAndSelect('product.brand', 'brand')
			.andWhere({
				basketProgram: true,
				loyaltyProductParams: {
					product: {
						loyaltyOffers: {
							department: {
								$or: [{ warehouseCode: department.warehouseCode }, { id: 1 }],
							},
							qty: { $gt: 0 },
						},
					},
				},
			})
			.orderBy({ basketProgramMinSum: 'asc', images: { id: 'asc' } })
			.getResult();

		const fileIds = Array.from(
			new Set(
				products.flatMap(product =>
					Array.isArray(product.fileIds)
						? product.fileIds.filter((id): id is number => typeof id === 'number')
						: [],
				),
			),
		);
		const files = fileIds.length
			? await this.em.find(FileEntity, { id: { $in: fileIds } })
			: [];
		const filePathById = new Map(
			files.map(file => [
				file.id,
				file.filepath.startsWith('/') || /^https?:\/\//i.test(file.filepath)
					? file.filepath
					: `/${file.filepath}`,
			]),
		);

		return products.map(i => {
			const imagesFromFiles =
				i.fileIds && i.fileIds.length > 0
					? i.fileIds
							.map(fileId => filePathById.get(fileId))
							.filter((path): path is string => Boolean(path))
							.map(path => ({ path }))
					: [];

			const legacyImages = i.images.map(im => ({ path: im.path }));

			return {
				name: i.name,
				description: i.description,
				basketProgramMinSum: i.basketProgramMinSum,
				images: legacyImages.length > 0 ? legacyImages : imagesFromFiles,
				loyaltyProductParams: i.loyaltyProductParams.map(lp => {
					let srok = 0;

					if (lp.product.loyaltyOffers.length === 1) {
						if (lp.product.loyaltyOffers[0].department.id !== department.id) {
							srok = srokFromMoscow as number;
						}
					}

					return {
						srok: srok,
						id: lp.id,
						paramValue: lp.paramValue,
						product: {
							oem: lp.product.oem,
							code: lp.product.brand.code,
						},
					};
				}),
			};
		});
	}

	async create(dto: LoyaltyCreateType): Promise<LoyaltyEntity> {
		const company = await this.em.findOne(CompanyEntity, dto.companyId);
		if (!company) {
			throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
		}

		const loyalty = this.loyaltyRepository.create({
			company,
			enabled: dto.enabled,
		});

		await this.em.persist(loyalty);

		// Создаем связанные brandRates, если они переданы
		if (dto.brandRates && dto.brandRates.length > 0) {
			for (const brandRateInput of dto.brandRates) {
				const brand = await this.em.findOne(BrandEntity, brandRateInput.brandId);
				if (!brand) {
					throw new NotFoundException(
						`Brand with ID ${brandRateInput.brandId} not found`,
					);
				}

				const brandRate = this.em.create(LoyaltyBrandRateEntity, {
					loyalty,
					brand,
					rate: brandRateInput.rate,
				});
				await this.em.persist(brandRate);
			}
		}

		// Сохраняем все изменения одним flush
		await this.em.flush();
		return loyalty;
	}

	async update(id: LoyaltyID, dto: LoyaltyUpdateType): Promise<LoyaltyEntity> {
		const loyalty = await this.loyaltyRepository.findOne(id);
		if (!loyalty) {
			throw new NotFoundException(`Loyalty with ID ${id} not found`);
		}

		if (dto.companyId !== undefined) {
			const company = await this.em.findOne(CompanyEntity, dto.companyId);
			if (!company) {
				throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
			}
			loyalty.company = company;
		}

		if (dto.enabled !== undefined) {
			loyalty.enabled = dto.enabled;
		}

		// Обновление brandRates
		if (dto.brandRates !== undefined) {
			// Получаем все существующие brandRates
			const existingBrandRates = await this.em.find(LoyaltyBrandRateEntity, {
				loyalty: { id },
			});
			const existingBrandRatesMapById = new Map(existingBrandRates.map(br => [br.id, br]));
			const existingBrandRatesMapByBrandId = new Map(
				existingBrandRates.map(br => [br.brand.id, br]),
			);

			// Проверяем, есть ли хотя бы один id в входных данных
			const hasProvidedIds = dto.brandRates.some(br => br.id !== undefined && br.id !== null);

			if (!hasProvidedIds) {
				// Если все id равны undefined/null - это означает полную пересборку
				// Удаляем все существующие brandRates
				for (const existingBrandRate of existingBrandRates) {
					await this.em.remove(existingBrandRate);
				}

				// Создаем новые brandRates из входных данных
				for (const brandRateInput of dto.brandRates) {
					const brand = await this.em.findOne(BrandEntity, brandRateInput.brandId);
					if (!brand) {
						throw new NotFoundException(
							`Brand with ID ${brandRateInput.brandId} not found`,
						);
					}

					const brandRate = this.em.create(LoyaltyBrandRateEntity, {
						loyalty,
						brand,
						rate: brandRateInput.rate,
					});
					await this.em.persist(brandRate);
				}
			} else {
				// Если есть id в входных данных - используем логику обновления по id
				const providedIds = new Set(
					dto.brandRates
						.filter(br => br.id !== undefined && br.id !== null)
						.map(br => br.id as string),
				);

				// Удаляем те, которых нет в новом списке
				for (const existingBrandRate of existingBrandRates) {
					if (!providedIds.has(existingBrandRate.id)) {
						await this.em.remove(existingBrandRate);
					}
				}

				// Обновляем существующие или создаем новые
				for (const brandRateInput of dto.brandRates) {
					const brand = await this.em.findOne(BrandEntity, brandRateInput.brandId);
					if (!brand) {
						throw new NotFoundException(
							`Brand with ID ${brandRateInput.brandId} not found`,
						);
					}

					if (brandRateInput.id && existingBrandRatesMapById.has(brandRateInput.id)) {
						// Обновляем существующий по id
						const existingBrandRate = existingBrandRatesMapById.get(brandRateInput.id);
						if (existingBrandRate) {
							existingBrandRate.brand = brand;
							existingBrandRate.rate = brandRateInput.rate;
							await this.em.persist(existingBrandRate);
						}
					} else if (existingBrandRatesMapByBrandId.has(brandRateInput.brandId)) {
						// Обновляем существующий по brandId (если id не указан, но brandId совпадает)
						const existingBrandRate = existingBrandRatesMapByBrandId.get(
							brandRateInput.brandId,
						);
						if (existingBrandRate) {
							existingBrandRate.rate = brandRateInput.rate;
							await this.em.persist(existingBrandRate);
						}
					} else {
						// Создаем новый
						const brandRate = this.em.create(LoyaltyBrandRateEntity, {
							loyalty,
							brand,
							rate: brandRateInput.rate,
						});
						await this.em.persist(brandRate);
					}
				}
			}
		}

		await this.em.persistAndFlush(loyalty);
		return loyalty;
	}

	async delete(id: LoyaltyID): Promise<boolean> {
		const loyalty = await this.loyaltyRepository.findOne(id);
		if (!loyalty) {
			throw new NotFoundException(`Loyalty with ID ${id} not found`);
		}

		await this.em.removeAndFlush(loyalty);
		return true;
	}
}
