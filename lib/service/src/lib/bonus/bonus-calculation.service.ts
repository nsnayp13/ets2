import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { LoyaltyEntity } from '../loyalty/loyalty.entity';
import { RealizationEntity } from '../realization/realization.entity';
import { LoyaltyRewardEntity } from '../loyalty/reward/loyalty-reward.entity';
import { BonusPersonEntity } from './bonus-person.entity';
import { BonusPersonRewardEntity } from './bonus-person-reward.entity';
import { BonusPersonBrandRateEntity } from './bonus-person-brand-rate.entity';
import { BonusRewardTypeEntity } from './bonus-reward-type.entity';
import { RealizationProductEntity } from '../realization-product/realization-product.entity';
import { LoyaltyBrandRateEntity } from '../loyalty/brand-rate/loyalty-brand-rate.entity';
import { BonusPersonDepartmentEntity } from './bonus-person-department.entity';

export class BonusCalculationError extends Error {
	type: string;
	reason: string;
	payload: Record<string, unknown>;
	message: string;

	constructor({ message = '', payload = {}, reason = '', type = '' }: any) {
		super(message);
		this.message = message;
		this.type = type;
		this.reason = reason;
		this.payload = payload;
	}
}

@Injectable()
export class BonusCalculationService {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Проверяет наличие сувениров в реализации
	 */
	async isRealizationHaveSouvenir(realization: RealizationEntity): Promise<boolean> {
		const products = await this.em.find(RealizationProductEntity, {
			realization: realization.id,
		});
		return products.some(product => +product.sum <= 1);
	}

	/**
	 * Рассчитывает баллы лояльности для реализации
	 */
	async calculateLoyaltyScope(
		loyalty: LoyaltyEntity,
		realization: RealizationEntity,
	): Promise<number> {
		let total = 0;
		const products = await this.em.find(
			RealizationProductEntity,
			{ realization: realization.id },
			{
				populate: ['product.brand'],
			},
		);

		for (const product of products) {
			const brand = product.product.brand;
			const brandRate = await this.em.findOne(LoyaltyBrandRateEntity, { loyalty, brand });

			if (brandRate && product.warehouseGoods) {
				total = total + (+product.sum / 1000) * brandRate.rate;
			}
		}
		return Math.round(total);
	}

	/**
	 * Рассчитывает бонусные баллы для бонусного человека
	 */
	async calculateBonusPersonScope(
		bonusPerson: BonusPersonEntity,
		realization: RealizationEntity,
	): Promise<number> {
		const brandRatesDefault = ['24', '3187', '48', '202', '344903', '2'];
		let total = 0;
		const products = await this.em.find(
			RealizationProductEntity,
			{ realization: realization.id },
			{
				populate: ['product.brand'],
			},
		);

		for (const product of products) {
			const brand = product.product.brand;
			const brandRate = await this.em.findOne(BonusPersonBrandRateEntity, {
				bonusPerson,
				brand,
			});
			if (brandRate) {
				total = total + (+product.sum / 1000) * brandRate.rate;
			} else if (!brandRate && brandRatesDefault.includes(brand.id.toString())) {
				total = total + (+product.sum / 1000) * 10;
			}
		}
		return Math.round(total);
	}

	/**
	 * Создает награду лояльности
	 */
	async createLoyaltyReward(
		loyalty: LoyaltyEntity,
		realization: RealizationEntity,
	): Promise<LoyaltyRewardEntity> {
		const rewardBefore = await this.em.findOne(LoyaltyRewardEntity, { realization });

		let rewardScope = await this.calculateLoyaltyScope(loyalty, realization);

		if (!rewardBefore) {
			if (await this.isRealizationHaveSouvenir(realization)) {
				rewardScope = 0;
			}

			const reward = new LoyaltyRewardEntity();
			reward.loyalty = loyalty;
			reward.dateCreate = new Date();
			reward.description = 'Реализация id ' + realization.id;
			reward.value = rewardScope;
			reward.realization = realization;
			reward.available = realization.isPaid;
			return reward;
		} else {
			throw new BonusCalculationError({
				message: 'Реализация выплачена ранее',
				reason: 'Выплата по реализации уже была произведена',
				payload: {
					rewardId: rewardBefore.id,
					value: rewardBefore.value,
					date: rewardBefore.dateCreate,
				},
			});
		}
	}

	/**
	 * Создает бонусную награду для бонусного человека
	 */
	async createBonusPersonReward(
		bonusPerson: BonusPersonEntity,
		realization: RealizationEntity,
	): Promise<BonusPersonRewardEntity | undefined> {
		// Проверяем, не была ли уже создана награда за эту реализацию
		const rewardBefore = await this.em.findOne(BonusPersonRewardEntity, { realization });

		if (rewardBefore) {
			throw new BonusCalculationError({
				message: 'Реализация выплачена ранее',
				reason: 'Выплата по реализации уже была произведена',
				payload: {
					rewardId: rewardBefore.id,
					value: rewardBefore.value,
					date: rewardBefore.dateCreate,
				},
			});
		}

		const description = 'Реализация id ' + realization.id;
		const personHasDepartment = await this.em.findOne(BonusPersonDepartmentEntity, {
			bonusPerson,
			department: realization.department,
		});

		const rewardScope = await this.calculateBonusPersonScope(bonusPerson, realization);

		if (personHasDepartment && rewardScope > 0) {
			const reward = new BonusPersonRewardEntity();
			reward.value = rewardScope;
			// Используем дату оплаты реализации, если она есть, иначе текущую дату
			reward.dateCreate = realization.datePayment || new Date();
			reward.title = 'Реализация от ' + new Date(realization.period).toLocaleString();
			reward.description = description;
			reward.bonusPerson = bonusPerson;
			reward.type = await this.em.findOne(BonusRewardTypeEntity, { id: 2 });
			reward.realization = realization;
			return reward;
		}
		return;
	}

	/**
	 * Активирует награду лояльности
	 */
	async enableLoyaltyReward(realization: RealizationEntity): Promise<LoyaltyRewardEntity> {
		const reward = await this.em.findOne(LoyaltyRewardEntity, { realization });
		if (!reward) {
			throw new BonusCalculationError({
				message: `Reward not found for realization #${realization.id}`,
			});
		}

		reward.available = true;
		return reward;
	}
}
