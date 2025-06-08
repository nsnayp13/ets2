import { Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { OrderService } from './order.service';
import { Order } from './order.model';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { AccountEntity } from '../account/account.entity';
import { AccountCtx } from '../../decorators/context.decorator';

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
		return orders.map<Order>(order => ({
			id: order.id,
			dateCreate: order.dateCreate,
			comment: order.comment,
			sum: order.items.reduce((acc, item) => (acc += item.price * item.qty), 0),
			items: order.items.map(item => ({
				id: item.id,
				name: item.offer.name,
				price: item.price,
				qty: item.qty,
				productId: item.offer.product.id,
				offerId: item.offer.id,
				oem: item.offer.product.oem,
				brand: item.offer.product.brand.code,
			})),
		}));
	}
}
