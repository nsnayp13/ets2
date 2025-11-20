import { Query, Resolver, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { ProductRepository } from '@ets/service';
import { ProductOutput } from './model/product.output';
import { ProductFilterInput } from './model/product-filter.input';
import { ProductCrossesFilterInput } from './model/product-crosses-filter.input';
import { BrandOutput } from '../brand/brand.output';
import { FKDataLoader } from '../loaders/universal.loader';
import { ProductOutputMapper } from './mappers/product-output.mapper';
import { BrandOutputMapper } from '../brand/brand-output.mapper';
import { BrandEntity } from '@ets/service';
import { ProductCrossesDataLoader } from './loaders/product-crosses.loader';
import { ProductImagesDataLoader } from './loaders/product-images.loader';
import { ProductParamsDataLoader } from './loaders/product-params.loader';
import { ProductImageOutputMapper } from './mappers/product-image-output.mapper';
import { ProductParamOutputMapper } from './mappers/product-param-output.mapper';
import { ProductImageOutput } from './model/product-image.output';
import { ProductParamOutput } from './model/product-param.output';

@Resolver(() => ProductOutput)
export class ProductResolver {
	constructor(
		private readonly productRepository: ProductRepository,
		private readonly fkDataLoader: FKDataLoader,
		private readonly productOutputMapper: ProductOutputMapper,
		private readonly brandOutputMapper: BrandOutputMapper,
		private readonly productCrossesDataLoader: ProductCrossesDataLoader,
		private readonly productImagesDataLoader: ProductImagesDataLoader,
		private readonly productParamsDataLoader: ProductParamsDataLoader,
		private readonly productImageOutputMapper: ProductImageOutputMapper,
		private readonly productParamOutputMapper: ProductParamOutputMapper,
	) {}

	@Query(() => [ProductOutput])
	async products(
		@Args('filter', { type: () => ProductFilterInput, nullable: true })
		filter?: ProductFilterInput,
	): Promise<ProductOutput[]> {
		const entities = await this.productRepository.filter(filter || {});
		return entities.map(entity => this.productOutputMapper.entityToOutput(entity));
	}

	@Query(() => ProductOutput, { nullable: true })
	async product(@Args('id', { type: () => Int }) id: number): Promise<ProductOutput | null> {
		const entities = await this.productRepository.filter({ ids: [id] });
		return entities[0] ? this.productOutputMapper.entityToOutput(entities[0]) : null;
	}

	@ResolveField(() => BrandOutput)
	async brand(@Parent() product: ProductOutput): Promise<BrandOutput> {
		const brandEntity = await this.fkDataLoader.create(BrandEntity).load(product.brandId);
		return this.brandOutputMapper.entityToOutput(brandEntity);
	}

	@ResolveField(() => [ProductOutput])
	async crosses(
		@Parent() product: ProductOutput,
		@Args('filter', { type: () => ProductCrossesFilterInput, nullable: true })
		filter?: ProductCrossesFilterInput,
	): Promise<ProductOutput[]> {
		const crossEntities = await this.productCrossesDataLoader
			.crosses()
			.load({ productId: product.id, filter });

		return crossEntities.map(entity => this.productOutputMapper.entityToOutput(entity));
	}

	@ResolveField(() => [ProductImageOutput])
	async images(@Parent() product: ProductOutput): Promise<ProductImageOutput[]> {
		const imageEntities = await this.productImagesDataLoader.byProduct().load(product.id);
		return imageEntities.map(entity => this.productImageOutputMapper.entityToOutput(entity));
	}

	@ResolveField(() => [ProductParamOutput])
	async params(@Parent() product: ProductOutput): Promise<ProductParamOutput[]> {
		const paramEntities = await this.productParamsDataLoader.byProduct().load(product.id);
		return paramEntities.map(entity => this.productParamOutputMapper.entityToOutput(entity));
	}

	// TODO: Добавить ResolveField для productType когда будет создан ProductTypeOutput
	// @ResolveField(() => ProductTypeOutput, { nullable: true })
	// async productType(@Parent() product: ProductOutput): Promise<ProductTypeOutput | null> {
	// 	if (!product.typeId) return null;
	// 	const typeEntity = await this.fkDataLoader.create(ProductTypeEntity).load(product.typeId);
	// 	return typeEntity ? this.productTypeOutputMapper.entityToOutput(typeEntity) : null;
	// }

	// TODO: Добавить ResolveField для crossGroup когда будет создан CrossGroupOutput
	// @ResolveField(() => CrossGroupOutput, { nullable: true })
	// async crossGroup(@Parent() product: ProductOutput): Promise<CrossGroupOutput | null> {
	// 	if (!product.crossGroupId) return null;
	// 	const crossGroupEntity = await this.fkDataLoader.create(CrossGroupEntity).load(product.crossGroupId);
	// 	return crossGroupEntity ? this.crossGroupOutputMapper.entityToOutput(crossGroupEntity) : null;
	// }

	// TODO: Добавить ResolveField для offers когда понадобится
	// Потребует создания специализированного DataLoader так как это OneToMany связь
	// @ResolveField(() => [OfferOutput])
	// async offers(@Parent() product: ProductOutput): Promise<OfferOutput[]> {
	// 	const offerEntities = await this.offersDataLoader.load(product.id);
	// 	return offerEntities.map(entity => this.offerOutputMapper.entityToOutput(entity));
	// }
}
