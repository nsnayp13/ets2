import { Query, Resolver, Args, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	PartnerPeriodMapEntity,
	PartnerPeriodMapRepository,
	PartnerPeriodMapFilterType,
	PartnerPeriodMapService,
} from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { PartnerPeriodMapOutput } from './model/partner-period-map.output';
import { PartnerPeriodMapFilterInput } from './model/partner-period-map-filter.input';
import { PartnerPeriodMapSaveDirectionsInput } from './model/partner-period-map-save-directions.input';
import { PartnerPeriodMapOutputMapper } from './mappers/partner-period-map-output.mapper';

@Resolver(() => PartnerPeriodMapOutput)
@UseGuards(AuthGuard)
export class PartnerPeriodMapResolver {
	constructor(
		@InjectRepository(PartnerPeriodMapEntity)
		private readonly partnerPeriodMapRepo: PartnerPeriodMapRepository,
		private readonly partnerPeriodMapService: PartnerPeriodMapService,
		private readonly partnerPeriodMapOutputMapper: PartnerPeriodMapOutputMapper,
		private readonly em: EntityManager,
	) {}

	@Query(() => [PartnerPeriodMapOutput])
	async partnerPeriodMaps(
		@Args('filter', { nullable: true }) filter?: PartnerPeriodMapFilterInput,
	): Promise<PartnerPeriodMapOutput[]> {
		const filterType: PartnerPeriodMapFilterType = filter || {};
		const entities = await this.partnerPeriodMapRepo.filter(filterType);
		await this.em.populate(entities, ['periodType', 'from', 'to']);
		return entities.map(entity =>
			this.partnerPeriodMapOutputMapper.entityToOutput(entity),
		);
	}

	@Mutation(() => [PartnerPeriodMapOutput])
	async savePartnerPeriodMapDirections(
		@Args('input') input: PartnerPeriodMapSaveDirectionsInput,
	): Promise<PartnerPeriodMapOutput[]> {
		const entities = await this.partnerPeriodMapService.saveDirections(input);
		return entities.map(entity =>
			this.partnerPeriodMapOutputMapper.entityToOutput(entity),
		);
	}
}
