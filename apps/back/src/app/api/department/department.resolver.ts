import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/core';
import { DepartmentEntity } from '@ets/service';
import { DepartmentOutput } from './department.model';

@Resolver(() => DepartmentOutput)
export class DepartmentResolver {
	constructor(private readonly em: EntityManager) {}

	@Query(() => [DepartmentOutput])
	async departments(): Promise<DepartmentOutput[]> {
		return this.em.find(DepartmentEntity, {});
	}

	@Query(() => DepartmentOutput, { nullable: true })
	async department(@Args('id', { type: () => Int }) id: number): Promise<DepartmentOutput> {
		return this.em.findOne(DepartmentEntity, { id });
	}
}
