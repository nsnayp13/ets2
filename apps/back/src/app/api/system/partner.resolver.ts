import { DepartmentService } from '@ets/service';
import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { Partner } from './model/partner.model';

@Resolver(() => Partner)
@UseGuards(AuthGuard)
export class PartnerResolver {
	constructor(private readonly departmentService: DepartmentService) {}

	@Query(() => [Partner])
	async partners(): Promise<Partner[]> {
		return this.departmentService.findAll();
	}

	@Query(() => Partner)
	async partner(@Args('id', { type: () => Int }) id: number): Promise<Partner> {
		return this.departmentService.findOne(id);
	}
}
