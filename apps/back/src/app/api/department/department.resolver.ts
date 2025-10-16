import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { DepartmentOutput } from './department.output';
import { DepartmentRepository } from '@ets/service';

@Resolver(() => DepartmentOutput)
export class DepartmentResolver {
	constructor(private readonly departmentRepo: DepartmentRepository) {}

	@Query(() => [DepartmentOutput])
	async departments(): Promise<DepartmentOutput[]> {
		return this.departmentRepo.findAll();
	}

	@Query(() => DepartmentOutput)
	async department(@Args('id', { type: () => Int }) id: number): Promise<DepartmentOutput> {
		return this.departmentRepo.findOne(id);
	}
}
