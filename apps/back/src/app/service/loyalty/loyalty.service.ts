import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { LoyaltyEntity } from './loyalty.entity';
import { LoyaltyBrandRateEntity } from './loyalty-brand-rate.entity';
import { AccountEntity } from '../account/account.entity';
import { BrandEntity } from '../testEntity/brand.entity';

@Injectable()
export class LoyaltyService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(LoyaltyEntity) private loyaltyRepo: EntityRepository<LoyaltyEntity>,
		@InjectRepository(LoyaltyBrandRateEntity) private loyaltyBrandRateRepo: EntityRepository<LoyaltyBrandRateEntity>,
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
		return this.loyaltyBrandRateRepo.find(
			{ loyalty },
			{ populate: ['brand'] },
		);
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
} 