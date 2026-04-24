import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity } from '../account/account.entity';
import { ItemEntity } from '../item/item.entity';
import { ItemStatusEntity } from '../item/item-status.entity';
import { OfferEntity } from '../offer/offer.entity';
import { OrderEntity } from './order.entity';
import { OrderRepository } from './order.repository';
import { AdminOrderDraftLineType } from './order.types';

/**
 * Order Service
 *
 * @description Оркестратор бизнес-логики для Order.
 * Использует Repository для запросов к БД.
 * НЕ знает о GraphQL (Input/Output типах).
 * Работает ТОЛЬКО с Entity и Types из lib/service.
 */
@Injectable()
export class OrderService {
	constructor(
		private readonly em: EntityManager,
		private readonly orderRepo: OrderRepository,
	) {}

	calculateOrderTotal(lines: Array<{ price?: number | null; qty?: number | null }>): number {
		return lines.reduce((sum, line) => sum + (line.price ?? 0) * (line.qty ?? 0), 0);
	}

	getMinimumOrderValidation(params: {
		account: AccountEntity;
		totalSum: number;
	}): {
		isValid: boolean;
		minOrderSum: number | null;
		message?: string;
	} {
		const minOrderSum =
			typeof params.account.minOrderSum === 'number' && params.account.minOrderSum > 0
				? params.account.minOrderSum
				: null;

		if (minOrderSum === null || params.totalSum >= minOrderSum) {
			return {
				isValid: true,
				minOrderSum,
			};
		}

		return {
			isValid: false,
			minOrderSum,
			message: `Минимальная сумма заказа ${minOrderSum} руб.`,
		};
	}

	assertMinimumOrderSum(params: { account: AccountEntity; totalSum: number }): void {
		const validation = this.getMinimumOrderValidation(params);
		if (!validation.isValid) {
			throw new BadRequestException(validation.message);
		}
	}

	/**
	 * Статус позиции по коду (например `O.` — оформленный заказ).
	 * Общая точка для `orderCreate` и админ-создания из черновика.
	 */
	async getItemStatusOrFail(code: string): Promise<ItemStatusEntity> {
		const status = await this.em.findOne(ItemStatusEntity, { code });
		if (!status) {
			throw new BadRequestException(`Статус позиции "${code}" не найден`);
		}
		return status;
	}

	/**
	 * Новый заказ (только шапка), как в {@link OrderEntity} + flush — без позиций.
	 */
	async createPersistedOrderHeader(
		account: AccountEntity,
		comment?: string | null,
		totalSum?: number | null,
	): Promise<OrderEntity> {
		if (typeof totalSum === 'number') {
			this.assertMinimumOrderSum({ account, totalSum });
		}

		const order = this.em.create(OrderEntity, {
			account,
			comment: comment ?? undefined,
			dateCreate: new Date(),
		});
		await this.em.persistAndFlush(order);
		return order;
	}

	/**
	 * Админ: один новый заказ и **новые** позиции `ItemEntity` в статусе `O.`.
	 * Существующие заказы и строки не трогает.
	 */
	async createAdminOrderFromDraftLines(params: {
		accountId: number;
		comment?: string | null;
		lines: AdminOrderDraftLineType[];
	}): Promise<OrderEntity> {
		const { accountId, comment, lines } = params;
		if (!lines?.length) {
			throw new BadRequestException('Список позиций пуст');
		}

		for (let i = 0; i < lines.length; i++) {
			const l = lines[i];
			if (!Number.isFinite(l.offerId) || l.offerId <= 0) {
				throw new BadRequestException(`Строка ${i + 1}: неверный offerId`);
			}
			if (!Number.isFinite(l.qty) || l.qty <= 0) {
				throw new BadRequestException(`Строка ${i + 1}: qty должно быть больше 0`);
			}
			if (!Number.isFinite(l.price) || l.price < 0) {
				throw new BadRequestException(`Строка ${i + 1}: price не может быть отрицательной`);
			}
		}

		const account = await this.em.findOne(AccountEntity, { id: accountId });
		if (!account) {
			throw new NotFoundException(`Аккаунт с id ${accountId} не найден`);
		}

		const offerIds = [...new Set(lines.map(l => l.offerId))];
		const offers = await this.em.find(OfferEntity, { id: { $in: offerIds } });
		const offerById = new Map(offers.map(o => [o.id, o]));
		for (const id of offerIds) {
			if (!offerById.has(id)) {
				throw new BadRequestException(`Предложение (offer) с id ${id} не найдено`);
			}
		}

		const orderStatus = await this.getItemStatusOrFail('O.');
		const totalSum = this.calculateOrderTotal(lines);
		const order = await this.createPersistedOrderHeader(account, comment, totalSum);

		for (const line of lines) {
			const offer = offerById.get(line.offerId)!;
			const item = new ItemEntity();
			item.account = account;
			item.offer = offer;
			item.order = order;
			item.status = orderStatus;
			item.qty = line.qty;
			item.price = line.price;
			item.dateCreate = new Date();
			item.avia = false;
			this.em.persist(item);
		}
		await this.em.flush();

		return order;
	}
}
