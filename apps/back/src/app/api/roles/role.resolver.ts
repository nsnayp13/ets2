import { Resolver, Query, Args, Int, Mutation } from '@nestjs/graphql';
import { BadRequestException } from '@nestjs/common';
import { RoleRepository, ModuleEntity, RoleEntity } from '@ets/service';
import { RoleOutput } from './model/role.output';
import { RoleOutputMapper } from './mappers/role-output.mapper';
import { EntityManager } from '@mikro-orm/postgresql';
import { RoleCreateInput } from './model/role-create.input';

const MODULE_ID = 5;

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

	@Mutation(() => RoleOutput)
	async createRoleForModule5(
		@Args('input', { type: () => RoleCreateInput }) input: RoleCreateInput,
	): Promise<RoleOutput> {
		const name = input?.name != null ? String(input.name).trim() : '';
		const title = input?.title != null ? String(input.title).trim() : null;
		const description =
			input?.description != null ? String(input.description).trim() : null;

		if (!name) {
			throw new BadRequestException('Поле name (ключ) обязательно');
		}

		const module = await this.em.getRepository(ModuleEntity).findOne(MODULE_ID);
		if (!module) {
			throw new BadRequestException(`Модуль ${MODULE_ID} не найден`);
		}

		const role = new RoleEntity();
		role.name = name;
		role.title = title ?? null;
		role.description = description ?? null;
		if (input.priority !== undefined) {
			role.priority = input.priority;
		}
		role.module = module;

		this.em.persist(role);
		await this.em.flush();
		await this.em.populate(role, ['module']);

		return this.roleOutputMapper.entityToOutput(role);
	}
}
