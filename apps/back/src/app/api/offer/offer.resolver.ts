import { Query, Resolver, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ProductEntity, PriceListEntity, BrandEntity, OfferRepository } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { OfferOutput } from './model/offer.output';
import { OfferFilterInput } from './model/offer-filter.input';
import { ProductOutput } from '../products/model/product.output';
import { PriceListOutput } from '../pricelist/model/price-list.output';
import { BrandOutput } from '../brand/brand.output';
import { FKDataLoader } from '../loaders/universal.loader';
import { OfferOutputMapper } from './mappers/offer-output.mapper';
import { PriceListOutputMapper } from '../pricelist/price-list-output.mapper';
import { BrandOutputMapper } from '../brand/brand-output.mapper';
import { ProductOutputMapper } from '../products/mappers/product-output.mapper';

@Resolver(() => OfferOutput)
@UseGuards(AuthGuard)
export class OfferResolver {
	constructor(
		private readonly offerRepo: OfferRepository,
		private readonly fkDataLoader: FKDataLoader,
		private readonly offerOutputMapper: OfferOutputMapper,
		private readonly priceListOutputMapper: PriceListOutputMapper,
		private readonly brandOutputMapper: BrandOutputMapper,
		private readonly productOutputMapper: ProductOutputMapper,
	) {}

	@Query(() => [OfferOutput])
	async offers_test(
		@Args('filter', { type: () => OfferFilterInput, nullable: true })
		filter?: OfferFilterInput,
	): Promise<OfferOutput[]> {
		const entities = await this.offerRepo.filter(filter || {});
		return entities.map(entity => this.offerOutputMapper.entityToOutput(entity));
	}

	// TODO Переименовать
	@Query(() => OfferOutput, { nullable: true })
	async offer(@Args('id', { type: () => Int }) id: number): Promise<OfferOutput | null> {
		return (await this.offers_test({ ids: [id] }))[0];
	}

	@ResolveField(() => ProductOutput, { nullable: true })
	async product(@Parent() offer: OfferOutput): Promise<ProductOutput | null> {
		const productEntity = await this.fkDataLoader.create(ProductEntity).load(offer.productId);
		return productEntity ? this.productOutputMapper.entityToOutput(productEntity) : null;
	}

	@ResolveField(() => PriceListOutput, { nullable: true })
	async priceList(@Parent() offer: OfferOutput): Promise<PriceListOutput | null> {
		if (!offer.priceListId) return null;

		const priceListEntity = await this.fkDataLoader
			.create(PriceListEntity)
			.load(offer.priceListId);
		return priceListEntity ? this.priceListOutputMapper.entityToOutput(priceListEntity) : null;
	}

	@ResolveField(() => BrandOutput, { nullable: true })
	async brand(@Parent() offer: OfferOutput): Promise<BrandOutput | null> {
		// Сначала получаем продукт
		const productEntity = await this.fkDataLoader.create(ProductEntity).load(offer.productId);
		if (!productEntity || !productEntity.brand) return null;

		// Затем получаем brand через его ID
		const brandEntity = await this.fkDataLoader
			.create(BrandEntity)
			.load(productEntity.brand.id);
		return brandEntity ? this.brandOutputMapper.entityToOutput(brandEntity) : null;
	}
}
