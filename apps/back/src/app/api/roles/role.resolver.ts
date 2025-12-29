import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { RoleRepository } from '@ets/service';
import { RoleOutput } from './model/role.output';
import { RoleOutputMapper } from './mappers/role-output.mapper';
import { EntityManager } from '@mikro-orm/postgresql';

@Resolver(() => RoleOutput)
export class RoleResolver {
	constructor(
		private readonly roleRepository: RoleRepository,
		private readonly roleOutputMapper: RoleOutputMapper,
		private readonly em: EntityManager,
	) {}

	@Query(() => [RoleOutput])
	async roles(
		@Args('moduleId', { type: () => Int, nullable: true }) moduleId?: number,
	): Promise<RoleOutput[]> {
		const filter: { moduleId?: number } = {};
		if (moduleId !== undefined) {
			filter.moduleId = moduleId;
		}
		const entities = await this.roleRepository.filter(filter);
		// Популируем связь module для доступа к module.id
		await this.em.populate(entities, ['module']);
		return entities.map(entity => this.roleOutputMapper.entityToOutput(entity));
	}

	@Query(() => RoleOutput, { nullable: true })
	async role(@Args('id', { type: () => Int }) id: number): Promise<RoleOutput | null> {
		const entities = await this.roleRepository.filter({ ids: [id] });
		if (entities.length === 0) {
			return null;
		}
		// Популируем связь module для доступа к module.id
		await this.em.populate(entities, ['module']);
		return this.roleOutputMapper.entityToOutput(entities[0]);
	}
}
