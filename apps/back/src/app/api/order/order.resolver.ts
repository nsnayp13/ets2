import { Query, Resolver, Args, Mutation, ResolveField, Parent, Float, Int } from '@nestjs/graphql';
import { ForbiddenException, UseGuards } from '@nestjs/common';
import {
	AccountEntity,
	BasketService,
	ItemEntity,
	OrderRepository,
	OrderService,
	ORDER_ADMIN_LIST_DEFAULT_LIMIT,
	OrderFilterType,
	UserEntity,
} from '@ets/service';
import { OrderOutput } from './model/order.output';
import { OrderFilterInput } from './model/order-filter.input';
import { AdminOrderCreateFromLinesInput } from './model/admin-order-create-from-lines.input';
import { OrderOutputMapper } from './mappers/order-output.mapper';
import { Order } from './model/order.model';
import { AccountCtx, ComponentRightsCtx } from '../../decorators/context.decorator';
import { OrderItem } from './model/order-item.model';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { OrderItemsDataLoader } from './loaders/order-items.loader';
import { OrderItemsCountDataLoader } from './loaders/order-items-count.loader';
import { OrderClientCompanyNameDataLoader } from './loaders/order-client-company-name.loader';
import { AccountClientResponsibleIdDataLoader } from './loaders/account-client-responsible-id.loader';
import { ItemOutput } from '../item/model/item.output';
import { ItemOutputMapper } from '../item/mappers/item-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { AccountOutput } from '../accounts/account.output';
import { AccountOutputMapper } from '../accounts/mappers/account-output.mapper';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { AuthGuard } from '../../guards/auth.guard';

/**
 * Order Resolver - Резолвер для работы с Order
 *
 * @description GraphQL резолвер для управления Order. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 * - Запросы с контекстом аккаунта (ordersAccountCtx) защищены AuthGuard для установки req.account и ролей.
 */
@Resolver(() => OrderOutput)
@UseGuards(AuthGuard)
export class OrderResolver {
	constructor(
		private readonly orderService: OrderService,
		private readonly orderRepo: OrderRepository,
		private basketService: BasketService,
		private readonly orderOutputMapper: OrderOutputMapper,
		private em: EntityManager,
		private readonly orderItemsLoader: OrderItemsDataLoader,
		private readonly orderItemsCountLoader: OrderItemsCountDataLoader,
		private readonly orderClientCompanyNameLoader: OrderClientCompanyNameDataLoader,
		private readonly accountClientResponsibleIdLoader: AccountClientResponsibleIdDataLoader,
		private readonly itemOutputMapper: ItemOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly accountOutputMapper: AccountOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
	) {}

	@Query(() => [Order])
	async ordersAccountCtx(@AccountCtx() account: AccountEntity): Promise<Order[]> {
		if (!account?.id) {
			return [];
		}
		const orders = await this.orderRepo.find(
			{ account: account.id },
			{
				populate: ['items.offer.product.brand'],
				limit: 100,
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

		const totalSum = this.orderService.calculateOrderTotal(
			basketItems.map(item => ({
				price: item.price,
				qty: item.qty,
			})),
		);
		const orderStatus = await this.orderService.getItemStatusOrFail('O.');
		const order = await this.orderService.createPersistedOrderHeader(account, comment, totalSum);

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

	/**
	 * Админ: создание **нового** заказа по строкам черновика (копия без изменения исходного заказа).
	 *
	 * - **GraphQL-имя мутации:** `adminOrderCreateFromLines`
	 * - **Право:** ключ компонента `clients` (как пункты админ-меню «Клиенты»), см. `ComponentRightsCtx`
	 */
	@Mutation(() => OrderOutput, {
		name: 'adminOrderCreateFromLines',
		description:
			'Новый заказ: accountId, опционально comment, lines { offerId, qty, price (с фронта) }. Существующие заказы не изменяются.',
	})
	@CreateRequestContext()
	async adminOrderCreateFromLines(
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
		@Args('input', { type: () => AdminOrderCreateFromLinesInput }) input: AdminOrderCreateFromLinesInput,
	): Promise<OrderOutput> {
		if (!componentRightsKeys.includes('clients')) {
			throw new ForbiddenException('Нет права доступа к разделу клиентов (clients)');
		}
		const order = await this.orderService.createAdminOrderFromDraftLines({
			accountId: input.accountId,
			comment: input.comment,
			lines: input.lines.map(l => ({ offerId: l.offerId, qty: l.qty, price: l.price })),
		});
		return this.orderOutputMapper.entityToOutput(order);
	}

	/**
	 * Одна карточка заказа по id (удобнее для модалки, чем `orders(filter: { ids: [id] })`).
	 */
	@Query(() => OrderOutput, { nullable: true })
	async order(@Args('id', { type: () => Int }) id: number): Promise<OrderOutput | null> {
		const entity = await this.orderRepo.findOne({ id });
		return entity ? this.orderOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Получение списка Order с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа OrderFilterInput
	 * @returns Promise<OrderOutput[]> - Массив Output моделей
	 */
	@Query(() => [OrderOutput])
	async orders(
		@Args('filter', { type: () => OrderFilterInput, nullable: true }) filter?: OrderFilterInput,
	): Promise<OrderOutput[]> {
		const domainFilter = this.toAdminOrdersListFilter(filter);
		const entities = await this.orderRepo.filter(domainFilter);
		return entities.map(entity => this.orderOutputMapper.entityToOutput(entity));
	}

	/**
	 * Для корневого списка админки: если фронт не передал `limit`, подставляем {@link ORDER_ADMIN_LIST_DEFAULT_LIMIT}.
	 */
	private toAdminOrdersListFilter(filter?: OrderFilterInput): OrderFilterType {
		const base: OrderFilterType = filter ? { ...filter } : {};
		if (base.limit == null) {
			base.limit = ORDER_ADMIN_LIST_DEFAULT_LIMIT;
		}
		return base;
	}

	/**
	 * ResolveField: items
	 *
	 * Ленивая загрузка позиций заказа через DataLoader, маппинг в ItemOutput.
	 */
	@ResolveField(() => [ItemOutput])
	async items(@Parent() parent: OrderOutput): Promise<ItemOutput[]> {
		const entities = await this.orderItemsLoader.byOrder().load(parent.id);
		return (entities ?? []).map(e => this.itemOutputMapper.entityToOutput(e));
	}

	/**
	 * ResolveField: sum
	 *
	 * Использует уже существующий DataLoader позиций заказа, чтобы переиспользовать кэш
	 * и не делать второй запрос, если поле items тоже запрошено.
	 */
	@ResolveField(() => Float, { name: 'sum', nullable: true })
	async sum(@Parent() parent: OrderOutput): Promise<number | null> {
		const items = await this.orderItemsLoader.byOrder().load(parent.id);
		if (!items || items.length === 0) return 0;
		return items.reduce((acc, it) => acc + (it.price ?? 0) * (it.qty ?? 0), 0);
	}

	@ResolveField(() => AccountOutput, { nullable: true })
	async account(@Parent() parent: OrderOutput): Promise<AccountOutput | null> {
		const accountId = parent.accountId;
		if (!accountId) return null;
		const entity = await this.fkDataLoader.create(AccountEntity).load(accountId);
		return entity ? this.accountOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => Int)
	async itemsCount(@Parent() parent: OrderOutput): Promise<number> {
		return this.orderItemsCountLoader.byOrder().load(parent.id);
	}

	@ResolveField(() => String, { nullable: true })
	async clientCompanyName(@Parent() parent: OrderOutput): Promise<string | null> {
		return this.orderClientCompanyNameLoader.byOrder().load(parent.id);
	}

	/**
	 * Менеджер клиента заказа — тот же смысл, что `ClientOutput.responsible` (client.responsible).
	 */
	@ResolveField(() => UserOutput, { nullable: true })
	async clientResponsible(@Parent() parent: OrderOutput): Promise<UserOutput | null> {
		const accountId = parent.accountId;
		if (accountId == null) {
			return null;
		}
		const responsibleId = await this.accountClientResponsibleIdLoader.byAccountId().load(accountId);
		if (responsibleId == null) {
			return null;
		}
		const userEntity = await this.fkDataLoader.create(UserEntity).load(responsibleId);
		return userEntity ? this.userOutputMapper.entityToOutput(userEntity) : null;
	}
}
