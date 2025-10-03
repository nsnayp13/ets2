import { DepartmentService } from '@ets/service';
import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { PartnerOutput } from './partner.output';
import { Logger } from '@nestjs/common';

@Resolver(() => PartnerOutput)
//@UseGuards(AuthGuard)
export class PartnerResolver {
	constructor(private readonly departmentService: DepartmentService) {}

	private logger = new Logger('PartnerResolver');

	@Query(() => [PartnerOutput])
	async partners(): Promise<PartnerOutput[]> {
		return this.departmentService.findAll();
	}

	@Query(() => PartnerOutput)
	async partner(@Args('id', { type: () => Int }) id: number): Promise<PartnerOutput> {
		this.logger.log(`Partner ${id}`);
		return this.departmentService.findOne(id);
	}
}
