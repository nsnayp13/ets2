import { Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserService, AccountEntity, OrderService, OrderItem } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { Order } from '@ets/service';
import { AccountCtx } from '../decorators/context.decorator';
import { AuthGuard } from '../guards/auth.guard';

@Resolver(() => Order)
@UseGuards(AuthGuard)
export class OrderResolver {
	constructor(
		private readonly em: EntityManager,
		private orderService: OrderService,
		private userService: UserService,
	) {}

	@Query(() => [Order])
	@CreateRequestContext()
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
}
