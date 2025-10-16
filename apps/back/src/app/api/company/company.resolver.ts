import { Query, Resolver, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { CompanyRepository } from '@ets/service';
import { CompanyOutput } from './model/company.output';
import { CompanyFilterInput } from './model/company-filter.input';
import { ClientOutput } from '../client/model/client.output';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { CompanyOutputMapper } from './mappers/company-output.mapper';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver(() => CompanyOutput)
@UseGuards(AuthGuard)
export class CompanyResolver {
	constructor(
		private readonly companyRepository: CompanyRepository,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly companyOutputMapper: CompanyOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
	) {}

	@Query(() => [CompanyOutput], {
		name: 'companies',
		description: 'Получение списка компаний с фильтрацией',
	})
	async companies(
		@Args('filter', { type: () => CompanyFilterInput, nullable: true })
		filter?: CompanyFilterInput,
	): Promise<CompanyOutput[]> {
		// ✅ Вызываем репозиторий напрямую для фильтрации
		const entities = await this.companyRepository.filter(filter || {});
		return entities.map(entity => this.companyOutputMapper.entityToOutput(entity));
	}

	@Query(() => CompanyOutput, { nullable: true })
	async company(@Args('id', { type: () => Int }) id: number): Promise<CompanyOutput | null> {
		return (await this.companies({ ids: [id] }))[0];
	}

	@ResolveField(() => [ClientOutput], { nullable: true })
	async clients(@Parent() company: CompanyOutput): Promise<ClientOutput[]> {
		// ✅ Используем DataLoader для оптимизации запросов
		const clientEntities = await this.clientDataLoader.clientsByCompany().load(company.id);
		return clientEntities.map(entity => this.clientOutputMapper.entityToOutput(entity));
	}
}
