import { Query, Resolver, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import {
	HitRepository,
	ProductEntity,
	AccountEntity,
	UserEntity,
	CatalogLevelEntity,
} from '@ets/service';
import { HitOutput } from './model/hit.output';
import { HitFilterInput } from './model/hit-filter.input';
import { HitOutputMapper } from './mappers/hit-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { ProductOutput } from '../products/model/product.output';
import { AccountOutput } from '../accounts/account.output';
import { UserOutput } from '../users/model/user.output';
import { CatalogLevelOutput } from '@ets/service';
import { ProductOutputMapper } from '../products/mappers/product-output.mapper';
import { AccountOutputMapper } from '../accounts/mappers/account-output.mapper';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { CatalogLevelOutputMapper } from '../catalog/mappers/catalog-level-output.mapper';
import { EntityManager } from '@mikro-orm/postgresql';
import { HitItemStatusDataLoader } from './loaders/hit-item-status.loader';

/**
 * Hit Resolver - Резолвер для работы с Hit
 *
 * @description GraphQL резолвер для управления Hit. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => HitOutput)
export class HitResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly hitRepo: HitRepository,
		private readonly hitOutputMapper: HitOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly productOutputMapper: ProductOutputMapper,
		private readonly accountOutputMapper: AccountOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly catalogLevelOutputMapper: CatalogLevelOutputMapper,
		private readonly hitItemStatusDataLoader: HitItemStatusDataLoader,
	) {}

	/**
	 * Получение списка Hit с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа HitFilterInput
	 * @returns Promise<HitOutput[]> - Массив Output моделей
	 */
	@Query(() => [HitOutput])
	async hits(
		@Args('filter', { type: () => HitFilterInput, nullable: true }) filter?: HitFilterInput,
	): Promise<HitOutput[]> {
		const entities = await this.hitRepo.filter(filter);
		await this.em.populate(entities, ['hitCatalog']);
		return entities.map(entity => this.hitOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение Hit по ID
	 *
	 * @param id - Идентификатор Hit
	 * @returns Promise<HitOutput | null> - Output модель или null
	 */
	@Query(() => HitOutput, { nullable: true })
	async hit(@Args('id', { type: () => Int }) id: number): Promise<HitOutput | null> {
		return (await this.hits({ ids: [id] }))[0];
	}

	/**
	 * Разрешение связи с продуктом
	 *
	 * @description ResolveField для получения связанного продукта. Parent всегда имеет тип основной модели Output (HitOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (ProductOutput).
	 *
	 * @param hit - Parent объект типа HitOutput (основная модель)
	 * @returns Promise<ProductOutput | null> - Связанный Output тип продукта или null
	 */
	@ResolveField(() => ProductOutput, { nullable: true })
	async product(@Parent() hit: HitOutput): Promise<ProductOutput | null> {
		const productId = hit.productId;
		if (!productId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(ProductEntity).load(productId);
		return entity ? this.productOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с аккаунтом
	 *
	 * @description ResolveField для получения связанного аккаунта. Parent всегда имеет тип основной модели Output (HitOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (AccountOutput).
	 *
	 * @param hit - Parent объект типа HitOutput (основная модель)
	 * @returns Promise<AccountOutput | null> - Связанный Output тип аккаунта или null
	 */
	@ResolveField(() => AccountOutput, { nullable: true })
	async account(@Parent() hit: HitOutput): Promise<AccountOutput | null> {
		const accountId = hit.accountId;
		if (!accountId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(AccountEntity).load(accountId);
		return entity ? this.accountOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с пользователем
	 *
	 * @description ResolveField для получения связанного пользователя. Parent всегда имеет тип основной модели Output (HitOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (UserOutput).
	 *
	 * @param hit - Parent объект типа HitOutput (основная модель)
	 * @returns Promise<UserOutput | null> - Связанный Output тип пользователя или null
	 */
	@ResolveField(() => UserOutput, { nullable: true })
	async user(@Parent() hit: HitOutput): Promise<UserOutput | null> {
		const userId = hit.userId;
		if (!userId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(UserEntity).load(userId);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с уровнем каталога
	 *
	 * @description ResolveField для получения связанного уровня каталога. Parent всегда имеет тип основной модели Output (HitOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (CatalogLevelOutput).
	 *
	 * @param hit - Parent объект типа HitOutput (основная модель)
	 * @returns Promise<CatalogLevelOutput | null> - Связанный Output тип уровня каталога или null
	 */
	@ResolveField(() => CatalogLevelOutput, { nullable: true })
	async catalogLevel(@Parent() hit: HitOutput): Promise<CatalogLevelOutput | null> {
		const catalogLevelId = hit.catalogLevelId;
		if (!catalogLevelId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(CatalogLevelEntity).load(catalogLevelId);
		return entity ? this.catalogLevelOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение поля isInBasket
	 *
	 * @description ResolveField для проверки наличия ItemEntity в корзине (без orderId).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param hit - Parent объект типа HitOutput (основная модель)
	 * @returns Promise<boolean> - true если ItemEntity существует для данного hit без orderId
	 */
	@ResolveField(() => Boolean, { nullable: true })
	async isInBasket(@Parent() hit: HitOutput): Promise<boolean> {
		return this.hitItemStatusDataLoader.isInBasket().load(hit.id);
	}

	/**
	 * Разрешение поля isInOrder
	 *
	 * @description ResolveField для проверки наличия ItemEntity в заказе (с orderId).
	 * Использует DataLoader для батчинга запросов и оптимизации производительности.
	 *
	 * @param hit - Parent объект типа HitOutput (основная модель)
	 * @returns Promise<boolean> - true если ItemEntity существует для данного hit с orderId
	 */
	@ResolveField(() => Boolean, { nullable: true })
	async isInOrder(@Parent() hit: HitOutput): Promise<boolean> {
		return this.hitItemStatusDataLoader.isInOrder().load(hit.id);
	}
}
