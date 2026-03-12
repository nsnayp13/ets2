import { Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import {
	PartnerPeriodTypeEntity,
	PartnerPeriodTypeRepository,
} from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { PartnerPeriodTypeOutput } from './partner-period-type.output';

@Resolver(() => PartnerPeriodTypeOutput)
@UseGuards(AuthGuard)
export class PartnerPeriodTypeResolver {
	constructor(
		@InjectRepository(PartnerPeriodTypeEntity)
		private readonly partnerPeriodTypeRepo: PartnerPeriodTypeRepository,
	) {}

	@Query(() => [PartnerPeriodTypeOutput])
	async partnerPeriodTypes(): Promise<PartnerPeriodTypeOutput[]> {
		const entities = await this.partnerPeriodTypeRepo.findAll();
		return entities.map(e => ({ id: e.id, name: e.name }));
	}
}
