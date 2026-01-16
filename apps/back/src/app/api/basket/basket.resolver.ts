import { Args, Mutation, Query, Resolver, Int, Subscription } from '@nestjs/graphql';
import {
	AccountEntity,
	BasketService,
	UserEntity,
	ItemEntity,
	ItemStatusEntity,
	OrderEntity,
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
import { BasketItemAddedOutput } from './model/basket-item-added.output';

/**
 * Типы для подписок корзины
 */
interface BasketSubscriptionPayload {
	basketItemAdded?: BasketItemAddedOutput;
}

interface BasketSubscriptionVariables {
	basketId?: number;
}

interface BasketSubscriptionContext {
	req?: {
		account?: AccountEntity;
		user?: UserEntity;
		headers?: Record<string, string>;
	};
}

@Resolver(() => BasketModel)
@UseGuards(AuthGuard)
@Roles(Role.MANAGER, Role.CLIENT)
export class BasketResolver {
	private readonly logger = new Logger(BasketResolver.name);

	constructor(
		private readonly basketService: BasketService,
		private readonly offerRequestService: OfferRequestService,
		private readonly em: EntityManager,
		@Inject(PUB_SUB) private readonly pubSub: PubSub,
	) {}

	@Query(() => [BasketModel])
	async baskets(@AccountCtx() account: AccountEntity): Promise<BasketModel[]> {
		return this.basketService.findAllForAccount(account);
	}

	@Query(() => BasketModel, { nullable: true })
	async basket(
		@Args('id') id: number,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel | null> {
		return this.basketService.findOneForAccount(id, account);
	}

	@Mutation(() => BasketModel)
	async createBasket(
		@Args('title') title: string,
		@Args('visible') visible: boolean,
		// @Args('input') input: CreateBasketInput,
		@AccountCtx() account: AccountEntity,
	): Promise<BasketModel> {
		return this.basketService.create(account, { title, visible });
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
		return this.basketService.addItemWithChecks(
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

		// Публикуем событие для подписчиков
		if (this.pubSub) {
			const payload: BasketItemAddedOutput = {
				...item,
				basketId,
				accountId: account.id,
				offerId,
			};

			await this.pubSub.publish('basketItemAdded', {
				basketItemAdded: payload,
			});

			this.logger.log(
				`Published basket item added event: itemId=${item.id}, basketId=${basketId}, accountId=${account.id}`,
			);
		}

		return item;
	}

	@Mutation(() => Boolean)
	async basketRemoveItem(
		@Args('basketId') basketId: number,
		@Args('offerId') offerId: number,
		@AccountCtx() account: AccountEntity,
	): Promise<boolean> {
		return this.basketService.removeItemFromBasket(account, basketId, offerId);
	}

	@Mutation(() => ItemModel)
	async basketUpdateItem(
		@AccountCtx() account: AccountEntity,
		// @UserCtx() user: UserEntity,
		@Args('itemId') itemId: number,
		@Args('price') price: number,
		@Args('qty') qty: number,
		@Args('avia', { nullable: true }) avia?: boolean,
	): Promise<ItemModel | null> {
		return this.basketService.updateBasketItem(account, itemId, price, qty, avia);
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

		// Получаем статус 'O.' для заказа
		const orderStatus = await this.em.findOne(ItemStatusEntity, { code: 'O.' });
		if (!orderStatus) {
			throw new Error('Статус заказа "O." не найден');
		}

		// Создаем новый заказ
		const order = this.em.create(OrderEntity, {
			account: orderAccount,
			comment,
			dateCreate: new Date(),
		});
		await this.em.persistAndFlush(order);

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
			const accountId = context?.req?.account?.id;
			if (typeof accountId !== 'number') {
				return false;
			}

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
}
