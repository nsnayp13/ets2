import { Query, Resolver, Args, ResolveField, Parent } from '@nestjs/graphql';
import { ItemRepository, ItemService, AccountEntity, HitEntity, OfferEntity } from '@ets/service';
import { ItemOutput } from './model/item.output';
import { ItemFilterInput } from './model/item-filter.input';
import { ItemOutputMapper } from './mappers/item-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { AccountOutput } from '../accounts/account.output';
import { HitOutput } from '../hit/model/hit.output';
import { OfferOutput } from '../offer/model/offer.output';
import { AccountOutputMapper } from '../accounts/mappers/account-output.mapper';
import { HitOutputMapper } from '../hit/mappers/hit-output.mapper';
import { OfferOutputMapper } from '../offer/mappers/offer-output.mapper';

/**
 * Item Resolver - Резолвер для работы с Item
 *
 * @description GraphQL резолвер для управления Item. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => ItemOutput)
export class ItemResolver {
	constructor(
		private readonly itemService: ItemService,
		private readonly itemRepo: ItemRepository,
		private readonly itemOutputMapper: ItemOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly accountOutputMapper: AccountOutputMapper,
		private readonly hitOutputMapper: HitOutputMapper,
		private readonly offerOutputMapper: OfferOutputMapper,
	) {}

	/**
	 * Получение списка Item с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа ItemFilterInput
	 * @returns Promise<ItemOutput[]> - Массив Output моделей
	 */
	@Query(() => [ItemOutput])
	async items(
		@Args('filter', { type: () => ItemFilterInput, nullable: true }) filter?: ItemFilterInput,
	): Promise<ItemOutput[]> {
		const entities = await this.itemRepo.filter(filter);
		return entities.map(entity => this.itemOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с Account
	 *
	 * @description ResolveField для получения связанного Account. Parent всегда имеет тип основной модели Output (ItemOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (AccountOutput).
	 *
	 * @param item - Parent объект типа ItemOutput (основная модель)
	 * @returns Promise<AccountOutput | null> - Связанный Output тип Account или null
	 */
	@ResolveField(() => AccountOutput, { nullable: true })
	async account(@Parent() item: ItemOutput): Promise<AccountOutput | null> {
		const accountId = item.accountId;
		if (!accountId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(AccountEntity).load(accountId);
		return entity ? this.accountOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с Hit
	 *
	 * @description ResolveField для получения связанного Hit. Parent всегда имеет тип основной модели Output (ItemOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (HitOutput).
	 *
	 * @param item - Parent объект типа ItemOutput (основная модель)
	 * @returns Promise<HitOutput | null> - Связанный Output тип Hit или null
	 */
	@ResolveField(() => HitOutput, { nullable: true })
	async hit(@Parent() item: ItemOutput): Promise<HitOutput | null> {
		const hitId = item.hitId;
		if (!hitId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(HitEntity).load(hitId);
		return entity ? this.hitOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с Offer
	 *
	 * @description ResolveField для получения связанного Offer. Parent всегда имеет тип основной модели Output (ItemOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (OfferOutput).
	 *
	 * @param item - Parent объект типа ItemOutput (основная модель)
	 * @returns Promise<OfferOutput | null> - Связанный Output тип Offer или null
	 */
	@ResolveField(() => OfferOutput, { nullable: true })
	async offer(@Parent() item: ItemOutput): Promise<OfferOutput | null> {
		const offerId = item.offerId;
		if (!offerId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(OfferEntity).load(offerId);
		return entity ? this.offerOutputMapper.entityToOutput(entity) : null;
	}
}
