import { Args, Query, Resolver, ResolveField, Parent, Int } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { EmailUploadInformationEntity } from '@ets/service';
import { EmailUploadInformationFilterInput } from './email-upload-information-filter.input';
import { EmailUploadInformationOutput } from './email-upload-information.output';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { PriceListModel } from '../pricelist/model/price-list.model';
import { UserOutput } from '../users/model/user.output';

type EmailUploadInformationPartial = Omit<EmailUploadInformationOutput, 'priceList' | 'user'> & {
	pricelistId?: number;
	userId?: number;
};

@Resolver(() => EmailUploadInformationOutput)
@UseGuards(AuthGuard)
export class EmailUploadInformationResolver {
	constructor(private readonly em: EntityManager) {}

	@Query(() => [EmailUploadInformationOutput], {
		name: 'emailUploadInformations',
		description: 'Get email upload informations with optional filtering',
	})
	async emailUploadInformations(
		@Args('filter', { type: () => EmailUploadInformationFilterInput, nullable: true })
		filter?: EmailUploadInformationFilterInput,
	): Promise<EmailUploadInformationPartial[]> {
		const where: { pricelist?: number } = {};

		if (filter?.priceListId) {
			where.pricelist = filter.priceListId;
		}

		const entities = await this.em.find(EmailUploadInformationEntity, where, {
			populate: ['user', 'pricelist'],
		});
		return entities;
	}

	@ResolveField(() => Int, { nullable: true })
	priceListId(@Parent() emailUploadInfo: EmailUploadInformationOutput): number | null {
		return emailUploadInfo?.priceList?.id ?? null;
	}

	@ResolveField(() => PriceListModel, { nullable: true })
	async priceList(
		@Parent() emailUploadInfo: EmailUploadInformationOutput,
	): Promise<PriceListModel | null> {
		return emailUploadInfo.priceList;
	}

	@ResolveField(() => Int, { nullable: true })
	userId(@Parent() emailUploadInfo: EmailUploadInformationPartial): number | null {
		return emailUploadInfo.userId ?? null;
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async user(
		@Parent() emailUploadInfo: EmailUploadInformationOutput,
	): Promise<UserOutput | null> {
		return emailUploadInfo.user;
	}
}
