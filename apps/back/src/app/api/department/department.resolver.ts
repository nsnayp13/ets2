import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { DepartmentOutput } from './department.output';
import { DepartmentRepository } from '@ets/service';
import { DepartmentOutputMapper } from './department-output.mapper';

@Resolver(() => DepartmentOutput)
export class DepartmentResolver {
	constructor(
		private readonly departmentRepo: DepartmentRepository,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
	) {}

	@Query(() => [DepartmentOutput])
	async departments(): Promise<DepartmentOutput[]> {
		const entities = await this.departmentRepo.findAll();
		return entities.map(entity => this.departmentOutputMapper.entityToOutput(entity));
	}

	@Query(() => DepartmentOutput)
	async department(@Args('id', { type: () => Int }) id: number): Promise<DepartmentOutput> {
		const entity = await this.departmentRepo.findOne(id);
		return this.departmentOutputMapper.entityToOutput(entity);
	}
}
