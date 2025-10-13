import { Args, Query, Resolver, ResolveField, Parent } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { PriceListUploadEntity } from '@ets/service';
import { PriceListUploadFilterInput } from './price-list-upload-filter.input';
import { PriceListUploadOutput } from './price-list-upload.output';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { userDataLoader } from '../users/loaders/user.loader';
import { UserBaseOutput } from '../users/model/user-base.output';
import { UserBaseOutputMapper } from '../users/mappers/user-base-output.mapper';
import { PriceListUploadOutputMapper } from './price-list-upload-output.mapper';

@Resolver(() => PriceListUploadOutput)
@UseGuards(AuthGuard)
export class PriceListUploadResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly userDataLoader: userDataLoader,
		private readonly userBaseOutputMapper: UserBaseOutputMapper,
		private readonly priceListUploadOutputMapper: PriceListUploadOutputMapper,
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
		});

		return entities.map(entity => this.priceListUploadOutputMapper.entityToOutput(entity));
	}

	@ResolveField(() => UserBaseOutput, { nullable: true })
	async user(@Parent() priceListUpload: PriceListUploadOutput): Promise<UserBaseOutput> {
		if (!priceListUpload.user?.id) {
			return null;
		}
		const userEntity = await this.userDataLoader.user().load(priceListUpload.user.id);
		return userEntity ? this.userBaseOutputMapper.entityToOutput(userEntity) : null;
	}
}
