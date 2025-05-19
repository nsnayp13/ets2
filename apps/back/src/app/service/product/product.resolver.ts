// import { Context, Query, Resolver } from '@nestjs/graphql';
// import { CreateRequestContext } from '@mikro-orm/core';
// import { EntityManager } from '@mikro-orm/postgresql';
// import { AuthGuard } from '../../guards/auth.guard';
// import { NotFoundException, UseGuards } from '@nestjs/common';
// import { ProductService } from './product.service';
// import { ProductFind } from './product-find.model';
// import { UserService } from '../user/user.service';
// import { AccountEntity } from '../entity/account.entity';
// import {ClientService} from "../client/client.service";
//
// @Resolver(() => ProductFind)
// @UseGuards(AuthGuard)
// export class ProductResolver {
// 	constructor(
// 		private readonly em: EntityManager,
// 		private productService: ProductService,
// 		private userService: UserService,
//     private clientService: ClientService,
// 	) {}
//
// 	@Query(() => ProductFind)
// 	@CreateRequestContext()
// 	async productFind(
// 		@Context() ctx: { req: { user: { email: string; id: number } } },
// 	): Promise<ProductFind> {
// 		const oem = '1315202037';
//
// 		const user = await this.userService.getRepo().findOne(5);
// 		if (!user.customerId) {
// 			throw new NotFoundException(`User ${user.id} has empty customerId`);
// 		}
// 		const account = await this.em.getRepository(AccountEntity).findOne(user.customerId);
// 		const productsByOem = await this.productService.searchByOem(oem);
//
//     this.clientService.
//
// 		const orders = await this.orderService.getRepo().find(
// 			{ account: { id: user.customerId } },
// 			{
// 				populate: ['items.offer.product.brand'],
// 				limit: 10,
// 				orderBy: { id: 'desc' },
// 			},
// 		);
// 		return orders.map<ProductFind>(order => ({
// 			id: order.id,
// 			dateCreate: order.dateCreate,
// 			comment: order.comment,
// 			sum: order.items.reduce((acc, item) => (acc += item.price * item.qty), 0),
// 			items: order.items.map(item => ({
// 				id: item.id,
// 				name: item.offer.name,
// 				price: item.price,
// 				qty: item.qty,
// 				productId: item.offer.product.id,
// 				offerId: item.offer.id,
// 				oem: item.offer.product.oem,
// 				brand: item.offer.product.brand.code,
// 			})),
// 		}));
// 	}
// }
