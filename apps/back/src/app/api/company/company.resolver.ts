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
import { CompanyHasAccountEnabledApiDataLoader } from './loaders/company-has-account-enabled-api.loader';
import { CompanyHasAccountEnabledAccessDataLoader } from './loaders/company-has-account-enabled-access.loader';

@Resolver(() => CompanyOutput)
@UseGuards(AuthGuard)
export class CompanyResolver {
	constructor(
		private readonly companyRepository: CompanyRepository,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly companyOutputMapper: CompanyOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
		private readonly companyHasAccountEnabledApiDataLoader: CompanyHasAccountEnabledApiDataLoader,
		private readonly companyHasAccountEnabledAccessDataLoader: CompanyHasAccountEnabledAccessDataLoader,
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

	/**
	 * Разрешение поля hasAccountEnabledApi - есть ли аккаунт с включенным API у любого клиента компании
	 */
	@ResolveField(() => Boolean)
	async hasAccountEnabledApi(@Parent() company: CompanyOutput): Promise<boolean> {
		return this.companyHasAccountEnabledApiDataLoader.hasAccountEnabledApi().load(company.id);
	}

	/**
	 * Разрешение поля hasAccountEnabledAccess - есть ли активный аккаунт у любого клиента компании
	 */
	@ResolveField(() => Boolean)
	async hasAccountEnabledAccess(@Parent() company: CompanyOutput): Promise<boolean> {
		return this.companyHasAccountEnabledAccessDataLoader
			.hasAccountEnabledAccess()
			.load(company.id);
	}
}
