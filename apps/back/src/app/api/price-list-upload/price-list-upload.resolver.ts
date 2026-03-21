import {
	Args,
	Query,
	Resolver,
	ResolveField,
	Parent,
	Mutation,
	ObjectType,
	Field,
	Int,
} from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { PriceListUploadEntity, UserEntity, PriceListEntity } from '@ets/service';
import { PriceListUploadFilterInput } from './price-list-upload-filter.input';
import { PriceListUploadOutput } from './price-list-upload.output';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserBaseOutput } from '../users/model/user-base.output';
import { UserBaseOutputMapper } from '../users/mappers/user-base-output.mapper';
import { PriceListUploadOutputMapper } from './price-list-upload-output.mapper';
import { PriceListOutput } from '../pricelist/model/price-list.output';
import { PriceListOutputMapper } from '../pricelist/price-list-output.mapper';
import { PricelistFileService } from '../pricelist/pricelist-file.service';

@Resolver(() => PriceListUploadOutput)
@UseGuards(AuthGuard)
export class PriceListUploadResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly fkDataLoader: FKDataLoader,
		private readonly userBaseOutputMapper: UserBaseOutputMapper,
		private readonly priceListUploadOutputMapper: PriceListUploadOutputMapper,
		private readonly priceListOutputMapper: PriceListOutputMapper,
		private readonly pricelistFileService: PricelistFileService,
	) {}

	@Query(() => [PriceListUploadOutput], {
		name: 'priceListUploads',
		description: 'Get price list uploads with optional filtering',
	})
	async priceListUploads(
		@Args('filter', { type: () => PriceListUploadFilterInput, nullable: true })
		filter?: PriceListUploadFilterInput,
	): Promise<PriceListUploadOutput[]> {
		const where: { pricelist?: number } = {};
		if (filter?.priceListId) {
			where.pricelist = filter.priceListId;
		}
		const entities = await this.em.find(PriceListUploadEntity, where, {
			orderBy: [{ dateCreate: 'DESC' }],
			populate: ['pricelist'],
		});
		return entities.map(entity => this.priceListUploadOutputMapper.entityToOutput(entity));
	}

	@ResolveField(() => UserBaseOutput, { nullable: true })
	async user(@Parent() priceListUpload: PriceListUploadOutput): Promise<UserBaseOutput> {
		if (!priceListUpload.userId) {
			return null;
		}
		const userEntity = await this.fkDataLoader.create(UserEntity).load(priceListUpload.userId);
		return userEntity ? this.userBaseOutputMapper.entityToOutput(userEntity) : null;
	}

	@ResolveField(() => PriceListOutput, { nullable: true })
	async priceList(
		@Parent() priceListUpload: PriceListUploadOutput,
	): Promise<PriceListOutput | null> {
		if (!priceListUpload.priceListId) {
			return null;
		}
		const priceListEntity = await this.fkDataLoader
			.create(PriceListEntity)
			.load(priceListUpload.priceListId);
		return priceListEntity ? this.priceListOutputMapper.entityToOutput(priceListEntity) : null;
	}

	@Mutation(() => RetryPriceListUploadResult, {
		name: 'retryPriceListUpload',
		description: 'Повторная обработка загрузки прайс-листа (добавляет задачу в очередь Bull)',
	})
	async retryPriceListUpload(
		@Args('uploadId', { type: () => Int }) uploadId: number,
	): Promise<RetryPriceListUploadResult> {
		return this.pricelistFileService.retryUpload(uploadId);
	}
}

@ObjectType()
export class RetryPriceListUploadResult {
	@Field()
	success!: boolean;

	@Field({ nullable: true })
	jobId?: string;

	@Field({ nullable: true })
	error?: string;
}
