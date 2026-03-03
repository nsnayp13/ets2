import { Resolver, Query } from '@nestjs/graphql';
import { DepartmentOutput } from './department.output';
import { DepartmentRepository } from '@ets/service';
import { DepartmentOutputMapper } from './department-output.mapper';

/**
 * Публичный resolver для списка подразделений (регистрация и др. без авторизации).
 */
@Resolver(() => DepartmentOutput)
export class DepartmentPublicResolver {
	constructor(
		private readonly departmentRepo: DepartmentRepository,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
	) {}

	@Query(() => [DepartmentOutput], {
		name: 'departmentsPublic',
		description: 'Публичный список подразделений (без авторизации)',
	})
	async departmentsPublic(): Promise<DepartmentOutput[]> {
		const entities = await this.departmentRepo.findAll();
		return entities.map(e => this.departmentOutputMapper.entityToOutput(e));
	}
}
