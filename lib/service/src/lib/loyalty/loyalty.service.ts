import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { LoyaltyEntity } from './loyalty.entity';
import { LoyaltyBrandRateEntity } from './loyalty-brand-rate.entity';
import { LoyaltyProductParamEntity } from './loyalty-product-param.entity';
import { LoyaltyProductOfferEntity } from './loyalty-product-offer.entity';
import { LoyaltyRealizationEntity } from './loyalty-realization.entity';
import { PartnerEntity } from '../department/partner.entity';
import { AccountEntity } from '../account/account.entity';
import { BrandEntity } from '../testEntity/brand.entity';
import { LoyaltyReportStatDto } from './loyalty-report-stat.dto';
import { BonusPersonEntity } from '../bonus/bonus-person.entity';
import { LoyaltyProductOrderEntity } from './loyalty-product-order.entity';
import { LoyaltyProductEntity } from './loyalty-product.entity';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';

@Injectable()
export class LoyaltyService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(LoyaltyEntity) private loyaltyRepo: EntityRepository<LoyaltyEntity>,
		@InjectRepository(LoyaltyBrandRateEntity)
		private loyaltyBrandRateRepo: EntityRepository<LoyaltyBrandRateEntity>,
	) {}

	/**
	 * Проверяет наличие активной программы лояльности для компании клиента
	 */
	async getActiveLoyalty(account: AccountEntity): Promise<LoyaltyEntity | null> {
		const accountWithCompany = await this.em.findOne(AccountEntity, account.id, {
			populate: ['clientAccount.client.company'],
		});

		if (!accountWithCompany?.clientAccount?.client?.company) {
			return null;
		}

		return this.loyaltyRepo.findOne({
			company: accountWithCompany.clientAccount.client.company,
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
	 * @param brandRates - Ставки для брендов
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

		return Math.round((price * brandRate.rate) / 100);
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
			return this.em.findOne(BonusPersonEntity, { id: id.toString() });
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
	async getLoyaltyOrderStat(periodFilter: { period: [Date, Date] }): Promise<any[]> {
		const loyaltyOrders = await this.em.find(
			LoyaltyProductOrderEntity,
			{
				order: {
					dateCreate: {
						$gte: periodFilter.period[0],
						$lte: periodFilter.period[1],
					},
				},
			},
			{
				populate: [
					'loyaltyProductParam.loyaltyProduct',
					'order.account.clientAccount.client.company',
					'order.account.clientAccount.client.department',
					'order.account.clientAccount.client.responsible',
					'order.items.offer.product.brand',
				],
				orderBy: [{ order: { id: 'desc' } }],
			},
		);

		return loyaltyOrders.map(lo => ({
			id: lo.id,
			price: lo.price,
			qty: lo.qty,
			loyaltyProductParam: {
				id: lo.loyaltyProductParam.id,
				name: lo.loyaltyProductParam.loyaltyProduct.name,
				param: lo.loyaltyProductParam.paramValue,
			},
			company: {
				id: lo.order.account?.clientAccount?.client?.company?.id,
				name: lo.order.account?.clientAccount?.client?.company?.name,
				responsibleId: lo.order.account?.clientAccount?.client?.responsible?.id,
				departmentId: lo.order.account?.clientAccount?.client?.department?.id,
			},
			order: {
				dateCreate: lo.order.dateCreate,
				id: lo.order.id,
				sumWirksam: lo.order.items
					.getItems()
					.filter(i => i.offer?.product.brand.id === 344903)
					.reduce((acc, i) => (acc += +i.price * +(i.qty as number)), 0),
			},
			type: lo.price > 0 ? 1 : 2,
		}));
	}

	/**
	 * Получает статистику по остаткам и заказам сувенирки за последние полгода
	 */
	async getReportStat(): Promise<LoyaltyReportStatDto[]> {
		const MONTHS_NUM = 6;
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth() - MONTHS_NUM + 1, 1, 0, 0, 0);

		// bulk-загрузка всех департаментов
		const departments = await this.em.find(PartnerEntity, {});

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
			{ product: allProductIds },
			{ populate: ['realization.partner'] },
		);

		// Индексируем офферы и реализации для быстрого доступа
		const offersByProduct = new Map<number, LoyaltyProductOfferEntity[]>();
		for (const offer of allOffers) {
			const productOffers = offersByProduct.get(offer.product.id) ?? [];
			productOffers.push(offer);
			offersByProduct.set(offer.product.id, productOffers);
		}

		const realizationsByProduct = new Map<number, LoyaltyRealizationEntity[]>();
		for (const real of allRealizations) {
			const productReals = realizationsByProduct.get(real.product.id) ?? [];
			productReals.push(real);
			realizationsByProduct.set(real.product.id, productReals);
		}

		const data: LoyaltyReportStatDto[] = [];

		for (const lProductsParam of lProductsParams) {
			const lProduct = lProductsParam.loyaltyProduct;
			const product = lProductsParam.product;
			const lOffers = offersByProduct.get(product.id) || [];
			const lRealizations = realizationsByProduct.get(product.id) || [];

			for (const department of departments) {
				const lOffer = lOffers.find(o => o.department.id === department.id);

				const stat: number[] = [];
				const statRealIds: number[][] = [];

				for (let i = 0; i < MONTHS_NUM; i++) {
					const startMonth = new Date(
						startDate.getFullYear(),
						startDate.getMonth() + i,
						1,
					);
					const endMonth = new Date(
						startDate.getFullYear(),
						startDate.getMonth() + i + 1,
						1,
					);

					const reals = lRealizations.filter(lr => {
						const realization = lr.realization;
						return (
							realization.period >= startMonth &&
							realization.period < endMonth &&
							realization.partner?.id === department.id
						);
					});

					stat.push(reals.reduce((acc, lr) => acc + (lr.qty ?? 0), 0));
					statRealIds.push(reals.map(lr => lr.realization.id));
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
		// Получаем клиента с департаментом
		const accountWithClient = await this.em.findOne(AccountEntity, account.id, {
			populate: ['clientAccount.client.department'],
		});

		if (!accountWithClient?.clientAccount?.client) {
			throw new Error('no department customer found');
		}

		const client = accountWithClient.clientAccount.client;

		const departmentMap = await this.em.find(
			PartnerMapEntity,
			{},
			{ populate: ['from', 'to'] },
		);
		const department = client.department;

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

		return products.map(i => ({
			name: i.name,
			description: i.description,
			basketProgramMinSum: i.basketProgramMinSum,
			images: i.images.getItems().map(im => ({ path: im.path })),
			loyaltyProductParams: i.loyaltyProductParams.getItems().map(lp => {
				let srok = 0;

				if (lp.product.loyaltyOffers.getItems().length === 1) {
					if (lp.product.loyaltyOffers.getItems()[0].department.id !== department.id) {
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
		}));
	}
}
