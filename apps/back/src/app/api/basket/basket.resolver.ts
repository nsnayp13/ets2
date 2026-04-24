import { Args, Mutation, Query, Resolver, Int, Subscription } from '@nestjs/graphql';
import {
	AccountEntity,
	BasketService,
	UserEntity,
	ItemEntity,
	OrderService,
	OfferRequestService,
	OfferRequestStatus,
} from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { BasketModel } from './model/basket.model';
import { ItemModel } from './model/item.model';
import { UseGuards, Logger, Inject } from '@nestjs/common';
import { AccountCtx, UserCtx } from '../../decorators/context.decorator';
import { AuthGuard, Roles } from '../../guards/auth.guard';
import { Role } from '../../enums';
import { Order } from '../order/model/order.model';
import { OrderItem } from '../order/model/order-item.model';
import { CreateRequestContext } from '@mikro-orm/core';
import { PUB_SUB } from '../../pubsub/pubsub.provider';
import { PubSub } from 'graphql-subscriptions';
import { mapOfferCalculatedToOutput } from './mappers/basket-output.mapper';
import { BasketItemAddedOutput } from './model/basket-item-added.output';
import { BasketItemRemovedOutput } from './model/basket-item-removed.output';
import { BasketItemUpdatedOutput } from './model/basket-item-updated.output';
import { BasketAddedOutput } from './model/basket-added.output';
import { BasketRemovedOutput } from './model/basket-removed.output';

/**
 * Типы для подписок корзины
 */
interface BasketSubscriptionPayload {
	basketItemAdded?: BasketItemAddedOutput;
	basketItemRemoved?: BasketItemRemovedOutput;
	basketItemUpdated?: BasketItemUpdatedOutput;
	basketAdded?: BasketAddedOutput;
	basketRemoved?: BasketRemovedOutput;
}

interface BasketSubscriptionVariables {
	basketId?: number;
	accountId?: number;
}

interface BasketSubscriptionContext {
	req?: {
		account?: { id: number };
		user?: UserEntity;
		headers?: Record<string, string>;
	};
}

function getAccountIdFromContext(ctx: BasketSubscriptionContext | undefined): number | null {
	const id = ctx?.req?.account?.id;
	if (typeof id === 'number') return id;
	const fromHeader = ctx?.req?.headers?.['account-id'] ?? ctx?.req?.headers?.['Account-Id'];
	const parsed = fromHeader ? parseInt(fromHeader, 10) : NaN;
	return Number.isNaN(parsed) ? null : parsed;
}

/** Приводит значение к Date для корректной сериализации DateTime в GraphQL (scalar ожидает объект Date, не строку). */
function toDate(value: Date | string | null | undefined): Date | undefined {
	if (value == null) return undefined;
	return value instanceof Date ? value : new Date(value);
}

@Resolver(() => BasketModel)
@UseGuards(AuthGuard)
@Roles(Role.MANAGER, Role.CLIENT)
export class BasketResolver {
	private readonly logger = new Logger(BasketResolver.name);

	constructor(
		private readonly basketService: BasketService,
		private readonly orderService: OrderService,
		private readonly offerRequestService: OfferRequestService,
		private readonly em: EntityManager,
		@Inject(PUB_SUB) private readonly pubSub: PubSub,
	) {}

	@Query(() => [BasketModel])
	async baskets(@AccountCtx() account: AccountEntity): Promise<BasketModel[]> {
		const baskets = await this.basketService.findAllForAccountEnsuringFirstWorkingBasket(account);
		return baskets.map(b => ({
			...b,
			dc: toDate(b.dc),
			offers: b.offers.map(mapOfferCalculatedToOutput),
		}));
	}

	@Query(() => BasketModel, { nullable: true })
	async basket(
		@Args('id') id: number,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel | null> {
		const basket = await this.basketService.findOneForAccount(id, account);
		if (!basket) return null;
		return {
			...basket,
			dc: toDate(basket.dc),
			offers: basket.offers.map(mapOfferCalculatedToOutput),
		};
	}

	@Mutation(() => BasketModel)
	async createBasket(
		@Args('title') title: string,
		@Args('visible') visible: boolean,
		// @Args('input') input: CreateBasketInput,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel> {
		const created = await this.basketService.create(account, { title, visible });
		const basketModel: BasketModel = {
			...created,
			dc: toDate(created.dc),
			offers: created.offers.map(mapOfferCalculatedToOutput),
		};
		if (this.pubSub) {
			await this.pubSub.publish('basketAdded', {
				basketAdded: { accountId: account.id, basket: basketModel },
			});
			this.logger.log(
				`Published basketAdded: basketId=${created.id}, accountId=${account.id}`,
			);
		}
		return basketModel;
	}

	@Mutation(() => Boolean)
	async basketDelete(
		@Args('basketId') basketId: number,
		@AccountCtx() account: AccountEntity,
	): Promise<boolean> {
		await this.basketService.deleteBasket(account, basketId);
		if (this.pubSub) {
			await this.pubSub.publish('basketRemoved', {
				basketRemoved: { accountId: account.id, basketId },
			});
			this.logger.log(
				`Published basketRemoved: basketId=${basketId}, accountId=${account.id}`,
			);
		}
		return true;
	}

	@Mutation(() => Boolean)
	/** @deprecated Используйте basketAddItem вместо этого метода */
	async addItemToBasket(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@Args('hitId') hitId: number,
		@Args('qty') qty: number,
		@Args('price') price: number,
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity,
		@Args('avia', { nullable: true }) avia?: boolean,
		@Args('ignoreMultyQty', { nullable: true, defaultValue: false }) ignoreMultyQty?: boolean,
	): Promise<ItemModel> {
		const item = await this.basketService.addItemWithChecks(
			account,
			user,
			basketId,
			offerId,
			hitId,
			qty,
			price,
			avia,
			ignoreMultyQty,
		);
		if (this.pubSub) {
			const basket = await this.basketService.findOneForAccount(basketId, account);
			const offer = basket?.offers?.find(o => Number(o.id) === Number(offerId));
			if (offer) {
				const payload: BasketItemAddedOutput = {
					basketId,
					accountId: account.id,
					offer: mapOfferCalculatedToOutput(offer),
				};
				await this.pubSub.publish('basketItemAdded', { basketItemAdded: payload });
			}
		}
		return item;
	}

	@Mutation(() => ItemModel)
	async basketAddItem(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@Args('hitId') hitId: number,
		@Args('qty') qty: number,
		@Args('price') price: number,
		@AccountCtx() account: AccountEntity,
		@UserCtx() user: UserEntity,
		@Args('avia', { nullable: true }) avia?: boolean,
		@Args('ignoreMultyQty', { nullable: true, defaultValue: false }) ignoreMultyQty?: boolean,
	): Promise<ItemModel> {
		const item = await this.basketService.addItemWithChecks(
			account,
			user,
			basketId,
			offerId,
			hitId,
			qty,
			price,
			avia,
			ignoreMultyQty,
		);

		if (this.pubSub) {
			const basket = await this.basketService.findOneForAccount(basketId, account);
			const offer = basket?.offers?.find(o => Number(o.id) === Number(offerId));
			if (offer) {
				const payload: BasketItemAddedOutput = {
					basketId,
					accountId: account.id,
					offer: mapOfferCalculatedToOutput(offer),
				};
				await this.pubSub.publish('basketItemAdded', { basketItemAdded: payload });
				this.logger.log(
					`Published basketItemAdded: basketId=${basketId}, offerId=${offerId}, accountId=${account.id}`,
				);
			}
		}

		return item;
	}

	@Mutation(() => Boolean)
	async basketRemoveItem(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@AccountCtx() account: AccountEntity,
	): Promise<boolean> {
		const result = await this.basketService.removeItemFromBasket(account, basketId, offerId);
		if (result.removed && this.pubSub) {
			const payload: BasketItemRemovedOutput = {
				accountId: account.id,
				basketItemId: result.basketItemId,
				basketId,
				offerId,
			};
			await this.pubSub.publish('basketItemRemoved', { basketItemRemoved: payload });
			this.logger.log(
				`Published basketItemRemoved: basketItemId=${result.basketItemId}, basketId=${basketId}, offerId=${offerId}`,
			);
		}
		return result.removed;
	}

	@Mutation(() => ItemModel, { nullable: true })
	async basketUpdateItem(
		@AccountCtx() account: AccountEntity,
		@Args('itemId') itemId: number,
		@Args('price') price: number,
		@Args('qty') qty: number,
		@Args('avia', { nullable: true }) avia?: boolean,
	): Promise<ItemModel | null> {
		const result = await this.basketService.updateBasketItem(account, itemId, price, qty, avia);
		if (this.pubSub) {
			if (result.item) {
				const basket = await this.basketService.findOneForAccount(result.basketId, account);
				const offer = basket?.offers?.find(o => Number(o.id) === Number(result.offerId));
				if (offer) {
					const payload: BasketItemUpdatedOutput = {
						basketId: result.basketId,
						accountId: account.id,
						offer: mapOfferCalculatedToOutput(offer),
					};
					await this.pubSub.publish('basketItemUpdated', { basketItemUpdated: payload });
					this.logger.log(
						`Published basketItemUpdated: basketId=${result.basketId}, offerId=${result.offerId}`,
					);
				}
			} else {
				const payload: BasketItemRemovedOutput = {
					accountId: account.id,
					basketItemId: result.basketItemId ?? 0,
					basketId: result.basketId,
					offerId: result.offerId,
				};
				await this.pubSub.publish('basketItemRemoved', { basketItemRemoved: payload });
				this.logger.log(
					`Published basketItemRemoved (qty=0): basketId=${result.basketId}, offerId=${result.offerId}`,
				);
			}
		}
		return result.item;
	}

	/**
	 * Создать заказ из корзины
	 * Если передан offerRequestId, account берется из offerRequest
	 */
	@Mutation(() => Order)
	@CreateRequestContext()
	async createOrder(
		@AccountCtx() account: AccountEntity,
		@Args('basketId', { type: () => Int }) basketId: number,
		@Args('comment', { nullable: true }) comment?: string,
		@Args('offerRequestId', { type: () => Int, nullable: true }) offerRequestId?: number,
	): Promise<Order> {
		// Если передан offerRequestId, берем account из offerRequest
		let orderAccount = account;
		if (offerRequestId) {
			const offerRequest = await this.offerRequestService.getById(offerRequestId);
			if (!offerRequest) {
				throw new Error(`Проценка с id ${offerRequestId} не найдена`);
			}
			orderAccount = offerRequest.account;
		}

		// Получаем корзину через сервис
		const basket = await this.basketService.findOneForAccount(basketId, orderAccount);
		if (!basket) {
			throw new Error(`Корзина с id ${basketId} не найдена`);
		}

		// Получаем все позиции из корзины со статусом 'B.' (ItemEntity)
		const basketItems = await this.em.find(
			ItemEntity,
			{
				basket: basketId,
				status: { code: 'B.' },
			},
			{ populate: ['offer', 'offer.product', 'offer.product.brand', 'status'] },
		);

		if (basketItems.length === 0) {
			throw new Error('В корзине нет товаров для заказа');
		}

		const totalSum = this.orderService.calculateOrderTotal(
			basketItems.map(item => ({
				price: item.price,
				qty: item.qty,
			})),
		);
		const orderStatus = await this.orderService.getItemStatusOrFail('O.');
		const order = await this.orderService.createPersistedOrderHeader(
			orderAccount,
			comment,
			totalSum,
		);

		// Обновляем все позиции: меняем статус на 'O.' и привязываем к заказу
		for (const item of basketItems) {
			item.status = orderStatus;
			item.order = order;
		}
		await this.em.flush();

		// Если передан offerRequestId, связываем заказ с проценкой и обновляем статус
		if (offerRequestId) {
			const offerRequest = await this.offerRequestService.getById(offerRequestId);
			if (offerRequest) {
				offerRequest.order = order;
				offerRequest.status = OfferRequestStatus.COMPLETED; // Устанавливаем статус "завершена"
				await this.em.flush();
			}
		}

		// Возвращаем созданный заказ в формате Order
		const items = basketItems.map(
			(item): OrderItem => ({
				id: item.id,
				name: item.offer.name,
				price: item.price,
				qty: item.qty || 0,
				productId: item.offer.product.id,
				offerId: item.offer.id,
				oem: item.offer.product.oem,
				brand: item.offer.product.brand.code,
			}),
		);

		return {
			id: order.id,
			dateCreate: order.dateCreate,
			comment: order.comment,
			sum: basketItems.reduce((acc, item) => (acc += item.price * (item.qty || 0)), 0),
			items,
		};
	}

	/**
	 * Подписка на добавление товара в корзину
	 * Требует авторизации и проверяет права доступа к корзине
	 */
	@Subscription(() => BasketItemAddedOutput, {
		filter: async (
			payload: BasketSubscriptionPayload | undefined,
			variables: BasketSubscriptionVariables | undefined,
			context: BasketSubscriptionContext | undefined,
		): Promise<boolean> => {
			const accountId = getAccountIdFromContext(context);
			if (accountId === null) return false;

			const itemPayload = payload?.basketItemAdded;
			if (!itemPayload || typeof itemPayload.basketId !== 'number') {
				return false;
			}

			const requestedBasketId = variables?.basketId;
			if (typeof requestedBasketId === 'number') {
				if (itemPayload.basketId !== requestedBasketId) {
					return false;
				}
			}

			const payloadAccountId = itemPayload.accountId;
			if (typeof payloadAccountId !== 'number') {
				return false;
			}

			return payloadAccountId === accountId;
		},
		resolve: (payload: BasketSubscriptionPayload): BasketItemAddedOutput => {
			const itemPayload = payload?.basketItemAdded;
			if (!itemPayload || typeof itemPayload.basketId !== 'number') {
				throw new Error('Invalid payload for basketItemAdded subscription');
			}
			return itemPayload;
		},
	})
	@UseGuards(AuthGuard)
	basketItemAdded(
		@Args('basketId', { type: () => Int, nullable: true }) basketId: number | undefined,
		@AccountCtx() account: AccountEntity,
	): AsyncIterableIterator<{ basketItemAdded: BasketItemAddedOutput }> {
		this.logger.log(
			`[BasketResolver] Subscription created for basket items${basketId ? ` (basketId: ${basketId})` : ''} by account ${account.id}`,
		);

		return this.pubSub.asyncIterableIterator<{
			basketItemAdded: BasketItemAddedOutput;
		}>('basketItemAdded');
	}

	@Subscription(() => BasketItemRemovedOutput, {
		filter: async (
			payload: BasketSubscriptionPayload | undefined,
			variables: BasketSubscriptionVariables | undefined,
			context: BasketSubscriptionContext | undefined,
		): Promise<boolean> => {
			const accountId = getAccountIdFromContext(context);
			if (accountId === null) return false;
			const itemPayload = payload?.basketItemRemoved;
			if (!itemPayload || typeof itemPayload.basketId !== 'number') return false;
			const requestedBasketId = variables?.basketId;
			if (typeof requestedBasketId === 'number' && itemPayload.basketId !== requestedBasketId)
				return false;
			return itemPayload.accountId === accountId;
		},
		resolve: (payload: BasketSubscriptionPayload): BasketItemRemovedOutput => {
			const itemPayload = payload?.basketItemRemoved;
			if (!itemPayload || typeof itemPayload.basketId !== 'number')
				throw new Error('Invalid payload for basketItemRemoved subscription');
			return itemPayload;
		},
	})
	@UseGuards(AuthGuard)
	basketItemRemoved(
		@Args('basketId', { type: () => Int, nullable: true }) basketId: number | undefined,
		@AccountCtx() account: AccountEntity,
	): AsyncIterableIterator<{ basketItemRemoved: BasketItemRemovedOutput }> {
		this.logger.log(
			`[BasketResolver] Subscription basketItemRemoved${basketId ? ` (basketId: ${basketId})` : ''} by account ${account.id}`,
		);
		return this.pubSub.asyncIterableIterator<{
			basketItemRemoved: BasketItemRemovedOutput;
		}>('basketItemRemoved');
	}

	@Subscription(() => BasketItemUpdatedOutput, {
		filter: async (
			payload: BasketSubscriptionPayload | undefined,
			variables: BasketSubscriptionVariables | undefined,
			context: BasketSubscriptionContext | undefined,
		): Promise<boolean> => {
			const accountId = getAccountIdFromContext(context);
			if (accountId === null) return false;
			const itemPayload = payload?.basketItemUpdated;
			if (!itemPayload || typeof itemPayload.basketId !== 'number') return false;
			const requestedBasketId = variables?.basketId;
			if (typeof requestedBasketId === 'number' && itemPayload.basketId !== requestedBasketId)
				return false;
			return itemPayload.accountId === accountId;
		},
		resolve: (payload: BasketSubscriptionPayload): BasketItemUpdatedOutput => {
			const itemPayload = payload?.basketItemUpdated;
			if (!itemPayload || typeof itemPayload.basketId !== 'number')
				throw new Error('Invalid payload for basketItemUpdated subscription');
			return itemPayload;
		},
	})
	@UseGuards(AuthGuard)
	basketItemUpdated(
		@Args('basketId', { type: () => Int, nullable: true }) basketId: number | undefined,
		@AccountCtx() account: AccountEntity,
	): AsyncIterableIterator<{ basketItemUpdated: BasketItemUpdatedOutput }> {
		this.logger.log(
			`[BasketResolver] Subscription basketItemUpdated${basketId ? ` (basketId: ${basketId})` : ''} by account ${account.id}`,
		);
		return this.pubSub.asyncIterableIterator<{
			basketItemUpdated: BasketItemUpdatedOutput;
		}>('basketItemUpdated');
	}

	@Subscription(() => BasketAddedOutput, {
		filter: async (
			payload: BasketSubscriptionPayload | undefined,
			variables: BasketSubscriptionVariables | undefined,
			context: BasketSubscriptionContext | undefined,
		): Promise<boolean> => {
			const accountId = getAccountIdFromContext(context);
			if (accountId === null) return false;
			const data = payload?.basketAdded;
			if (!data || typeof data.accountId !== 'number') return false;
			const requestedAccountId = variables?.accountId;
			if (typeof requestedAccountId === 'number' && data.accountId !== requestedAccountId)
				return false;
			return data.accountId === accountId;
		},
		resolve: (payload: BasketSubscriptionPayload): BasketAddedOutput => {
			const data = payload?.basketAdded;
			if (!data) throw new Error('Invalid payload for basketAdded subscription');
			return data;
		},
	})
	@UseGuards(AuthGuard)
	basketAdded(
		@Args('accountId', { type: () => Int, nullable: true }) accountId: number | undefined,
		@AccountCtx() account: AccountEntity,
	): AsyncIterableIterator<{ basketAdded: BasketAddedOutput }> {
		this.logger.log(
			`[BasketResolver] Subscription basketAdded${accountId ? ` (accountId: ${accountId})` : ''} by account ${account.id}`,
		);
		return this.pubSub.asyncIterableIterator<{ basketAdded: BasketAddedOutput }>('basketAdded');
	}

	@Subscription(() => BasketRemovedOutput, {
		filter: async (
			payload: BasketSubscriptionPayload | undefined,
			variables: BasketSubscriptionVariables | undefined,
			context: BasketSubscriptionContext | undefined,
		): Promise<boolean> => {
			const accountId = getAccountIdFromContext(context);
			if (accountId === null) return false;
			const data = payload?.basketRemoved;
			if (!data || typeof data.accountId !== 'number') return false;
			const requestedAccountId = variables?.accountId;
			if (typeof requestedAccountId === 'number' && data.accountId !== requestedAccountId)
				return false;
			return data.accountId === accountId;
		},
		resolve: (payload: BasketSubscriptionPayload): BasketRemovedOutput => {
			const data = payload?.basketRemoved;
			if (!data) throw new Error('Invalid payload for basketRemoved subscription');
			return data;
		},
	})
	@UseGuards(AuthGuard)
	basketRemoved(
		@Args('accountId', { type: () => Int, nullable: true }) accountId: number | undefined,
		@AccountCtx() account: AccountEntity,
	): AsyncIterableIterator<{ basketRemoved: BasketRemovedOutput }> {
		this.logger.log(
			`[BasketResolver] Subscription basketRemoved${accountId ? ` (accountId: ${accountId})` : ''} by account ${account.id}`,
		);
		return this.pubSub.asyncIterableIterator<{
			basketRemoved: BasketRemovedOutput;
		}>('basketRemoved');
	}
}
