import { Resolver, Query, Args, Int, Mutation } from '@nestjs/graphql';
import { UseGuards, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { DepartmentOutput } from './department.output';
import {
	DepartmentRepository,
	DepartmentEntity,
	UserEntity,
	ClientRepository,
	ClientService,
	CompanyEntity,
} from '@ets/service';
import { DepartmentOutputMapper } from './department-output.mapper';
import { AuthGuard } from '../../guards/auth.guard';
import { DepartmentResponsibleCreateInput } from './model/department-responsible-create.input';
import { ClientDataLoader } from '../client/loaders/client.loader';

@Resolver(() => DepartmentOutput)
@UseGuards(AuthGuard)
export class DepartmentResolver {
	constructor(
		private readonly departmentRepo: DepartmentRepository,
		private readonly clientRepo: ClientRepository,
		private readonly clientService: ClientService,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly em: EntityManager,
		private readonly clientDataLoader: ClientDataLoader,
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

	@Mutation(() => Boolean)
	async createDepartmentWithResponsible(
		@Args('input') input: DepartmentResponsibleCreateInput,
	): Promise<boolean> {
		// Проверяем существование компании
		const company = await this.em.findOne(CompanyEntity, input.companyId);
		if (!company) {
			throw new NotFoundException(`Company with ID ${input.companyId} not found`);
		}

		const department = await this.em.findOne(DepartmentEntity, input.departmentId);
		if (!department) {
			throw new NotFoundException(`Department with ID ${input.departmentId} not found`);
		}

		const responsible = await this.em.findOne(UserEntity, input.responsibleId);
		if (!responsible) {
			throw new NotFoundException(`User with ID ${input.responsibleId} not found`);
		}

		// Проверяем, что у компании еще нет клиента с таким подразделением
		const existingClient = await this.clientRepo.findOne({
			company: { id: input.companyId },
			department: { id: input.departmentId },
		});
		if (existingClient) {
			throw new NotFoundException(
				`Client for company ${input.companyId} and department ${input.departmentId} already exists`,
			);
		}

		// Создаем нового клиента
		await this.clientService.create({
			companyId: input.companyId,
			departmentId: input.departmentId,
			responsibleId: input.responsibleId,
		});

		// Убеждаемся, что изменения сохранены
		await this.em.flush();

		// Очищаем кэш DataLoader для клиентов этой компании
		// Это гарантирует, что при следующем запросе будут загружены актуальные данные
		this.clientDataLoader.clearClientsByCompanyCache(input.companyId);

		return true;
	}
}
