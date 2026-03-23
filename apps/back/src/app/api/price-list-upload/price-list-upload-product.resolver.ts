import { Args, Query, Resolver, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { PriceListUploadProductEntity, PriceListUploadEntity, ProductEntity } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { FKDataLoader } from '../loaders/universal.loader';
import { PriceListUploadProductOutput } from './price-list-upload-product.output';
import { PriceListUploadProductFilterInput } from './price-list-upload-product-filter.input';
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
			{ orderBy: { id: 'ASC' } },
		);
		return entities.map(e => this.priceListUploadProductOutputMapper.entityToOutput(e));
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
