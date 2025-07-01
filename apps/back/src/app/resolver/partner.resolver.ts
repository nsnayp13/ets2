import { Partner, DepartmentService } from '@ets/service';
import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { CreateRequestContext } from '@mikro-orm/core';
import { AuthGuard } from '../guards/auth.guard';

@Resolver(() => Partner)
@UseGuards(AuthGuard)
export class PartnerResolver {
	constructor(private readonly departmentService: DepartmentService) {}

	@Query(() => [Partner])
	@CreateRequestContext()
	async partners(): Promise<Partner[]> {
		return this.departmentService.findAll();
	}

	@Query(() => Partner)
	@CreateRequestContext()
	async partner(@Args('id', { type: () => Int }) id: number): Promise<Partner> {
		return this.departmentService.findOne(id);
	}
}
