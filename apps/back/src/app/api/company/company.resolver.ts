import { Query, Resolver, Args, Int, ResolveField, Parent, Float, Mutation } from '@nestjs/graphql';
import { CompanyRepository, CompanyService, CompanyWizardService } from '@ets/service';
import { CompanyOutput } from './model/company.output';
import { CompanyFilterInput } from './model/company-filter.input';
import { CompanyPatchInput } from './model/company-patch.input';
import { CompanyWizardCreateInput } from './model/company-wizard-create.input';
import { ClientOutput } from '../client/model/client.output';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { CompanyOutputMapper } from './mappers/company-output.mapper';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { CompanyHasAccountEnabledApiDataLoader } from './loaders/company-has-account-enabled-api.loader';
import { CompanyHasAccountEnabledAccessDataLoader } from './loaders/company-has-account-enabled-access.loader';
import { CompanyLoyaltyScopeDataLoader } from './loaders/company-loyalty-scope.loader';
import { CompanyOzonScopeDataLoader } from './loaders/company-ozon-scope.loader';

@Resolver(() => CompanyOutput)
@UseGuards(AuthGuard)
export class CompanyResolver {
	constructor(
		private readonly companyRepository: CompanyRepository,
		private readonly companyService: CompanyService,
		private readonly companyWizardService: CompanyWizardService,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly companyOutputMapper: CompanyOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
		private readonly companyHasAccountEnabledApiDataLoader: CompanyHasAccountEnabledApiDataLoader,
		private readonly companyHasAccountEnabledAccessDataLoader: CompanyHasAccountEnabledAccessDataLoader,
		private readonly companyLoyaltyScopeDataLoader: CompanyLoyaltyScopeDataLoader,
		private readonly companyOzonScopeDataLoader: CompanyOzonScopeDataLoader,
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

	/**
	 * Разрешение поля loyaltyScope - сумма доступных наград лояльности для компании
	 */
	@ResolveField(() => Float, { nullable: true })
	async loyaltyScope(@Parent() company: CompanyOutput): Promise<number | null> {
		const scope = await this.companyLoyaltyScopeDataLoader.loyaltyScope().load(company.id);
		return scope > 0 ? scope : null;
	}

	/**
	 * Разрешение поля ozonScope - сумма наград бонусных лиц для компании
	 */
	@ResolveField(() => Float, { nullable: true })
	async ozonScope(@Parent() company: CompanyOutput): Promise<number | null> {
		const scope = await this.companyOzonScopeDataLoader.ozonScope().load(company.id);
		return scope > 0 ? scope : null;
	}

	/**
	 * PATCH мутация для обновления компании
	 *
	 * @description Мутация для частичного обновления компании. Принимает опциональные поля.
	 *
	 * @param input - Input модель CompanyPatchInput с опциональными полями для обновления
	 * @returns Promise<CompanyOutput> - Output модель обновленной компании
	 */
	@Mutation(() => CompanyOutput)
	async patchCompany(@Args('input') input: CompanyPatchInput): Promise<CompanyOutput> {
		const entity = await this.companyService.patch(input.id, input);
		return this.companyOutputMapper.entityToOutput(entity);
	}

	/**
	 * Мутация для создания компании через wizard
	 *
	 * @description Принимает все данные из wizard формы, создает Account, Contractor, Company, Client и все связи
	 *
	 * @param input - Input модель CompanyWizardCreateInput со всеми полями всех форм
	 * @returns Promise<CompanyOutput> - Созданная компания
	 */
	@Mutation(() => CompanyOutput, { name: 'companyWizardCreate' })
	async companyWizardCreate(
		@Args('input', { type: () => CompanyWizardCreateInput }) input: CompanyWizardCreateInput,
	): Promise<CompanyOutput> {
		// Input реализует CompanyWizardData, поэтому можно передать напрямую
		const company = await this.companyWizardService.createWizard(input);

		// Возвращаем CompanyOutput
		return this.companyOutputMapper.entityToOutput(company);
	}
}
