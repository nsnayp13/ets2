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
}
