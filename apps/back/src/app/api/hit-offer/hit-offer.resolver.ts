import { Query, Resolver, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { HitOfferRepository, HitOfferService, HitEntity, OfferEntity } from '@ets/service';
import { HitOfferOutput } from './model/hit-offer.output';
import { HitOfferFilterInput } from './model/hit-offer-filter.input';
import { HitOfferOutputMapper } from './mappers/hit-offer-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { HitOutput } from '../hit/model/hit.output';
import { OfferOutput } from '../offer/model/offer.output';
import { HitOutputMapper } from '../hit/mappers/hit-output.mapper';
import { OfferOutputMapper } from '../offer/mappers/offer-output.mapper';

/**
 * HitOffer Resolver - Резолвер для работы с HitOffer
 *
 * @description GraphQL резолвер для управления HitOffer. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => HitOfferOutput)
export class HitOfferResolver {
	constructor(
		private readonly hitOfferService: HitOfferService,
		private readonly hitOfferRepo: HitOfferRepository,
		private readonly hitOfferOutputMapper: HitOfferOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly hitOutputMapper: HitOutputMapper,
		private readonly offerOutputMapper: OfferOutputMapper,
	) {}

	/**
	 * Получение списка HitOffer с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа HitOfferFilterInput
	 * @returns Promise<HitOfferOutput[]> - Массив Output моделей
	 */
	@Query(() => [HitOfferOutput])
	async hitOffers(
		@Args('filter', { type: () => HitOfferFilterInput, nullable: true })
		filter?: HitOfferFilterInput,
	): Promise<HitOfferOutput[]> {
		const entities = await this.hitOfferRepo.filter(filter);
		return entities.map(entity => this.hitOfferOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение HitOffer по ID
	 *
	 * @param id - Идентификатор HitOffer
	 * @returns Promise<HitOfferOutput | null> - Output модель или null
	 */
	@Query(() => HitOfferOutput, { nullable: true })
	async hitOffer(@Args('id', { type: () => Int }) id: number): Promise<HitOfferOutput | null> {
		const entities = await this.hitOfferRepo.filter({ ids: [id] });
		return entities[0] ? this.hitOfferOutputMapper.entityToOutput(entities[0]) : null;
	}

	/**
	 * Разрешение связи с Hit
	 *
	 * @description ResolveField для получения связанного Hit. Parent всегда имеет тип основной модели Output (HitOfferOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (HitOutput).
	 *
	 * @param hitOffer - Parent объект типа HitOfferOutput (основная модель)
	 * @returns Promise<HitOutput | null> - Связанный Output тип Hit или null
	 */
	@ResolveField(() => HitOutput, { nullable: true })
	async hit(@Parent() hitOffer: HitOfferOutput): Promise<HitOutput | null> {
		const hitId = hitOffer.hitId;
		if (!hitId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(HitEntity).load(hitId);
		return entity ? this.hitOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с Offer
	 *
	 * @description ResolveField для получения связанного Offer. Parent всегда имеет тип основной модели Output (HitOfferOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (OfferOutput).
	 *
	 * @param hitOffer - Parent объект типа HitOfferOutput (основная модель)
	 * @returns Promise<OfferOutput | null> - Связанный Output тип Offer или null
	 */
	@ResolveField(() => OfferOutput, { nullable: true })
	async offer(@Parent() hitOffer: HitOfferOutput): Promise<OfferOutput | null> {
		const offerId = hitOffer.offerId;
		if (!offerId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(OfferEntity).load(offerId);
		return entity ? this.offerOutputMapper.entityToOutput(entity) : null;
	}
}
