import { Args, Query, Resolver, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { FilterQuery, QueryOrder } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { PriceListUploadProductEntity, PriceListUploadEntity, ProductEntity } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { FKDataLoader } from '../loaders/universal.loader';
import { PriceListUploadProductOutput } from './price-list-upload-product.output';
import { PriceListUploadProductFilterInput } from './price-list-upload-product-filter.input';
import { PriceListUploadProductPageFilterInput } from './price-list-upload-product-page-filter.input';
import { PriceListUploadProductPageOutput } from './price-list-upload-product-page.output';
import { PriceListUploadProductOutputMapper } from './price-list-upload-product-output.mapper';
import { ProductOutput } from '../products/model/product.output';
import { ProductOutputMapper } from '../products/mappers/product-output.mapper';

@Resolver(() => PriceListUploadProductOutput)
@UseGuards(AuthGuard)
export class PriceListUploadProductResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly fkDataLoader: FKDataLoader,
		private readonly priceListUploadProductOutputMapper: PriceListUploadProductOutputMapper,
		private readonly productOutputMapper: ProductOutputMapper,
	) {}

	@Query(() => [PriceListUploadProductOutput], {
		name: 'priceListUploadProducts',
		description:
			'Строки импорта (price_list_upload_product) по ID записи загрузки (price_list_upload.id, как в priceListUploads)',
	})
	async priceListUploadProducts(
		@Args('filter', { type: () => PriceListUploadProductFilterInput })
		filter: PriceListUploadProductFilterInput,
	): Promise<PriceListUploadProductOutput[]> {
		const uploadRef = this.em.getReference(PriceListUploadEntity, filter.priceListUploadId);
		const entities = await this.em.find(
			PriceListUploadProductEntity,
			{ priceListUpload: uploadRef },
			/** Детерминированный порядок по PK — без него страницы при offset/limit могут «плавать». */
			{ orderBy: { id: QueryOrder.ASC } },
		);
		return entities.map(e => this.priceListUploadProductOutputMapper.entityToOutput(e));
	}

	@Query(() => PriceListUploadProductPageOutput, {
		name: 'priceListUploadProductsPage',
		description:
			'Страница строк импорта с totalCount для пагинации (без изменения priceListUploadProducts). ' +
			'Порядок фиксирован: price_list_upload_product.id ASC — стабильные skip/take.',
	})
	async priceListUploadProductsPage(
		@Args('filter', { type: () => PriceListUploadProductPageFilterInput })
		filter: PriceListUploadProductPageFilterInput,
	): Promise<PriceListUploadProductPageOutput> {
		const take = Math.min(filter.take ?? 500, 500);
		const skip = filter.skip ?? 0;
		const uploadRef = this.em.getReference(PriceListUploadEntity, filter.priceListUploadId);
		const oemExact = filter.productOem?.trim();
		const where: FilterQuery<PriceListUploadProductEntity> = { priceListUpload: uploadRef };
		if (oemExact) {
			where.product = { oem: oemExact };
		}
		const [entities, totalCount] = await this.em.findAndCount(PriceListUploadProductEntity, where, {
			orderBy: { id: QueryOrder.ASC },
			limit: take,
			offset: skip,
		});
		return {
			items: entities.map(e => this.priceListUploadProductOutputMapper.entityToOutput(e)),
			totalCount,
		};
	}

	@ResolveField(() => ProductOutput, { nullable: true })
	async product(@Parent() row: PriceListUploadProductOutput): Promise<ProductOutput | null> {
		if (row.productId == null) {
			return null;
		}
		const entity = await this.fkDataLoader.create(ProductEntity).load(row.productId);
		return entity ? this.productOutputMapper.entityToOutput(entity) : null;
	}
}
