import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { Partner } from './partner.model';
import { DepartmentService } from './department.service';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { FieldsGql } from '../../utils/fields-gql.decorator';

@Resolver(() => Partner)
export class PartnerResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly departmentService: DepartmentService,
		// private readonly em: EntityManager,
	) {}

	@Query(() => [Partner])
	@CreateRequestContext()
	async partners(@FieldsGql() fields: Record<string, any>): Promise<Partner[]> {
		console.log(fields);
		return this.departmentService.findAll();
	}

	@Query(() => Partner)
	@CreateRequestContext()
	async partner(@Args('id', { type: () => Int }) id: number): Promise<Partner> {
		return this.departmentService.findOne(id);
	}

	// @Mutation(() => Partner)
	// async createPartner(
	//   @Args('input') input: CreatePartnerInput,
	// ): Promise<Partner> {
	//   return this.partnerService.create(input);
	// }
	//
	// @Mutation(() => Partner)
	// async updatePartner(
	//   @Args('id', { type: () => Int }) id: number,
	//   @Args('input') input: CreatePartnerInput,
	// ): Promise<Partner> {
	//   return this.partnerService.update(id, input);
	// }

	@Mutation(() => Boolean)
	async deletePartner(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		return this.departmentService.delete(id);
	}
}
