import { Args, Query, Resolver, ResolveField, Parent, Int } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { PriceListUploadEntity } from '@ets/service';
import { PriceListUploadFilterInput } from './price-list-upload-filter.input';
import { PriceListUploadOutput } from './price-list-upload.output';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { PriceListModel } from '../pricelist/model/price-list.model';
import { UserOutput } from '../users/model/user.output';

type PriceListUploadPartial = Omit<PriceListUploadOutput, 'priceList' | 'user'> & {
	pricelistId?: number;
	userId?: number;
};

@Resolver(() => PriceListUploadOutput)
@UseGuards(AuthGuard)
export class PriceListUploadResolver {
	constructor(private readonly em: EntityManager) {}

	@Query(() => [PriceListUploadOutput], {
		name: 'priceListUploads',
		description: 'Get price list uploads with optional filtering',
	})
	async priceListUploads(
		@Args('filter', { type: () => PriceListUploadFilterInput, nullable: true })
		filter?: PriceListUploadFilterInput,
	): Promise<PriceListUploadPartial[]> {
		const where: { pricelist?: number } = {};

		if (filter?.priceListId) {
			where.pricelist = filter.priceListId;
		}

		const entities = await this.em.find(PriceListUploadEntity, where, {
			populate: ['user', 'pricelist'],
		});
		return entities;
	}

	@ResolveField(() => Int, { nullable: true })
	priceListId(@Parent() priceListUpload: PriceListUploadOutput): number | null {
		return priceListUpload?.priceList?.id ?? null;
	}

	@ResolveField(() => PriceListModel, { nullable: true })
	async priceList(
		@Parent() priceListUpload: PriceListUploadOutput,
	): Promise<PriceListModel | null> {
		return priceListUpload.priceList;
	}

	@ResolveField(() => Int, { nullable: true })
	userId(@Parent() priceListUpload: PriceListUploadPartial): number | null {
		return priceListUpload.userId ?? null;
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async user(@Parent() priceListUpload: PriceListUploadOutput): Promise<UserOutput | null> {
		return priceListUpload.user;
	}
}
