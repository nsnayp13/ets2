import { Query, Resolver, Args, Mutation } from '@nestjs/graphql';
import {
	AccountEntity,
	OrderService,
	BasketService,
	OrderEntity,
	ItemEntity,
	ItemStatusEntity,
} from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AccountCtx } from '../../decorators/context.decorator';
import { Order } from './model/order.model';
import { AuthGuard } from '../../guards/auth.guard';
import { EntityManager } from '@mikro-orm/postgresql';
import { CreateRequestContext } from '@mikro-orm/core';
import { OrderItem } from './model/order-item.model';

@Resolver(() => Order)
@UseGuards(AuthGuard)
export class OrderResolver {
	constructor(
		private orderService: OrderService,
		private basketService: BasketService,
		private em: EntityManager,
	) {}

	@Query(() => [Order])
	async orders(@AccountCtx() account: AccountEntity): Promise<Order[]> {
		const orders = await this.orderService.getRepo().find(
			{ account },
			{
				populate: ['items.offer.product.brand'],
				limit: 10,
				orderBy: { id: 'desc' },
			},
		);
		return orders.map((order): Order => {
			const items = order.items.toArray().map(
				(item): OrderItem => ({
					id: item.id,
					name: item.offer.name,
					price: item.price,
					qty: item.qty,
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
				sum: order.items.toArray().reduce((acc, item) => (acc += item.price * item.qty), 0),
				items,
			};
		});
	}

	@Mutation(() => Order)
	@CreateRequestContext()
	async orderCreate(
		@AccountCtx() account: AccountEntity,
		@Args('basketId') basketId: number,
		@Args('comment', { nullable: true }) comment?: string,
	): Promise<Order> {
		// Получаем корзину через сервис
		const basket = await this.basketService.findOneForAccount(basketId, account);
		if (!basket) {
			throw new Error(`Корзина с id ${basketId} не найдена`);
		}

		// Получаем все позиции из корзины со статусом 'B.' (ItemEntity)
		const basketItems = await this.em.find(
			ItemEntity,
			{
				basket: basketId,
				id: { $in: basket.offers.map(item => item.basketItem.id) },
			},
			{ populate: ['offer', 'offer.product', 'offer.product.brand'] },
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
			account,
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

		// Возвращаем созданный заказ в формате Order
		const items = basketItems.map(
			(item): OrderItem => ({
				id: item.id,
				name: item.offer.name,
				price: item.price,
				qty: item.qty,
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
}
