import { Query, Resolver, Args, Int, ResolveField, Parent, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AccountRepository, AccountService } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountOutput } from './account.output';
import { AccountFilterInput } from './model/account-filter.input';
import { AccountPatchInput } from './model/account-patch.input';
import { AccountCreateInput } from './model/account-create.input';
import { ClientOutput } from '../client/model/client.output';
import { DepartmentOutput } from '../department/department.output';
import { ContractorOutput } from '../contractor/model/contractor.output';
import { CompanyOutput } from '../company/model/company.output';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { FKDataLoader } from '../loaders/universal.loader';
import { ContractorDataLoader } from '../contractor/loaders/contractor.loader';
import { CompanyDataLoader } from '../company/loaders/company.loader';
import { AccountOutputMapper } from './mappers/account-output.mapper';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';
import { DepartmentOutputMapper } from '../department/department-output.mapper';
import { ContractorOutputMapper } from '../contractor/mappers/contractor-output.mapper';
import { CompanyOutputMapper } from '../company/mappers/company-output.mapper';
import { DepartmentEntity } from '@ets/service';
import { OrderByAccountDataLoader } from '../order/loaders/order-by-account.loader';
import { OrderOutput } from '../order/model/order.output';
import { OrderOutputMapper } from '../order/mappers/order-output.mapper';
import { MinOrderSumOptionOutput } from './model/min-order-sum-option.output';
import { EntityManager } from '@mikro-orm/postgresql';

@Resolver(() => AccountOutput)
@UseGuards(AuthGuard)
export class AccountResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly accountRepository: AccountRepository,
		private readonly accountService: AccountService,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly fkDataLoader: FKDataLoader,
		private readonly contractorDataLoader: ContractorDataLoader,
		private readonly companyDataLoader: CompanyDataLoader,
		private readonly accountOutputMapper: AccountOutputMapper,
		private readonly clientOutputMapper: ClientOutputMapper,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly contractorOutputMapper: ContractorOutputMapper,
		private readonly companyOutputMapper: CompanyOutputMapper,
		private readonly orderByAccountLoader: OrderByAccountDataLoader,
		private readonly orderOutputMapper: OrderOutputMapper,
	) {}

	@Query(() => [AccountOutput])
	async accounts(
		@Args('filter', { type: () => AccountFilterInput, nullable: true })
		filter?: AccountFilterInput,
	): Promise<AccountOutput[]> {
		const entities = await this.accountRepository.filter(filter || {});
		return entities.map(entity => this.accountOutputMapper.entityToOutput(entity));
	}

	@Query(() => AccountOutput, { nullable: true })
	async account(@Args('id', { type: () => Int }) id: number): Promise<AccountOutput | null> {
		const entities = await this.accountRepository.filter({ ids: [id] });
		return entities[0] ? this.accountOutputMapper.entityToOutput(entities[0]) : null;
	}

	@Query(() => [MinOrderSumOptionOutput])
	async minOrderSumOptions(): Promise<MinOrderSumOptionOutput[]> {
		const rows = await this.em.getConnection().execute<Array<{ id: number; label: string }>>(
			`
			select
				m.id as id,
				coalesce(
					nullif(to_jsonb(m) ->> 'label', ''),
					nullif(to_jsonb(m) ->> 'title', ''),
					nullif(to_jsonb(m) ->> 'name', ''),
					nullif(to_jsonb(m) ->> 'value', ''),
					nullif(to_jsonb(m) ->> 'sum', ''),
					concat('ID ', m.id::text)
				) as label
			from cstmr.min_order_sum m
			where coalesce((to_jsonb(m) ->> 'active')::boolean, true) = true
			order by m.id
			`,
		);
		return (rows ?? []).map(row => ({
			id: Number(row.id),
			label: String(row.label),
		}));
	}

	@ResolveField(() => ClientOutput, { nullable: true })
	async client(@Parent() account: AccountOutput): Promise<ClientOutput | null> {
		const clientEntity = await this.clientDataLoader.clientByAccount().load(account.id);
		return clientEntity ? this.clientOutputMapper.entityToOutput(clientEntity) : null;
	}

	@ResolveField(() => DepartmentOutput, { nullable: true })
	async branch(@Parent() account: AccountOutput): Promise<DepartmentOutput | null> {
		const branchId = account.branchId;
		if (!branchId) {
			return null;
		}
		const branchEntity = await this.fkDataLoader.create(DepartmentEntity).load(branchId);
		return branchEntity ? this.departmentOutputMapper.entityToOutput(branchEntity) : null;
	}

	@ResolveField(() => ContractorOutput, { nullable: true })
	async contractorDefault(@Parent() account: AccountOutput): Promise<ContractorOutput | null> {
		const contractorId = account.contractorDefaultId;
		if (!contractorId) {
			return null;
		}
		const contractorEntity = await this.contractorDataLoader.contractor().load(contractorId);
		return contractorEntity
			? this.contractorOutputMapper.entityToOutput(contractorEntity)
			: null;
	}

	@ResolveField(() => CompanyOutput, { nullable: true })
	async company(@Parent() account: AccountOutput): Promise<CompanyOutput | null> {
		const clientEntity = await this.clientDataLoader.clientByAccount().load(account.id);
		if (!clientEntity) {
			return null;
		}
		const companyId = clientEntity.company?.id;
		if (!companyId) {
			return null;
		}
		const companyEntity = await this.companyDataLoader.company().load(companyId);
		return companyEntity ? this.companyOutputMapper.entityToOutput(companyEntity) : null;
	}

	@ResolveField(() => [OrderOutput])
	async orders(@Parent() account: AccountOutput): Promise<OrderOutput[]> {
		const entities = await this.orderByAccountLoader.byAccount().load(account.id);
		return (entities ?? []).map(e => this.orderOutputMapper.entityToOutput(e));
	}

	@Mutation(() => AccountOutput)
	async patchAccount(@Args('input') input: AccountPatchInput): Promise<AccountOutput> {
		const entity = await this.accountService.patch(input.id, input);
		return this.accountOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => AccountOutput)
	async createAccount(@Args('input') input: AccountCreateInput): Promise<AccountOutput> {
		const entity = await this.accountService.create(input);
		return this.accountOutputMapper.entityToOutput(entity);
	}
}
