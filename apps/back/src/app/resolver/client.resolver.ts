// import { Args, Info, Query, Resolver } from '@nestjs/graphql';
// import { ClientService, ClientListModel, ClientFilterInput } from '@ets/service';
// import { UseGuards } from '@nestjs/common';
// import { AuthGuard } from '../guards/auth.guard';
// import { Preloadable } from '../../../../../lib/service/src/lib/graphql/decorators/preloadable.decorator';
// import { GraphQLResolveInfo } from 'graphql';
// import { DataPreloaderService } from '../../../../../lib/service/src/lib/graphql/data-preloader.service';
//
// @Resolver(() => ClientListModel)
// @UseGuards(AuthGuard)
// export class ClientResolver {
// 	@Preloadable('company')
// 	private readonly companyLoader: CompanyLoader;
//
// 	@Preloadable('account')
// 	private readonly accountLoader: AccountLoader;
//
// 	@Preloadable('contractor')
// 	private readonly contractorLoader: ContractorLoader;
//
// 	@Preloadable('responsible')
// 	private readonly userLoader: UserLoader;
//
// 	constructor(
// 		private readonly clientService: ClientService,
// 		private readonly dataPreloader: DataPreloaderService,
// 		companyLoader: CompanyLoader,
// 		accountLoader: AccountLoader,
// 		contractorLoader: ContractorLoader,
// 		userLoader: UserLoader,
// 	) {
// 		this.companyLoader = companyLoader;
// 		this.accountLoader = accountLoader;
// 		this.contractorLoader = contractorLoader;
// 		this.userLoader = userLoader;
//
// 		this.dataPreloader.init(this);
// 	}
//
// 	@Query(() => [ClientOutput], {
// 		name: 'clients',
// 		description: 'Get clients with optional filtering',
// 	})
// 	async getClients(
// 		@Args('filter', { type: () => ClientFilterInput, nullable: true })
// 		filter?: ClientFilterInput,
// 		@Info() info?: GraphQLResolveInfo,
// 	): Promise<ClientOutput[]> {
// 		const clients = await this.clientService.findWithFilters(filter);
//
// 		await this.dataPreloader.preloadForEntities('Client', clients, info);
//
// 		return clients;
// 	}

// Альтернативный способ с использованием HasField декоратора:
// @Query(() => [ClientListModel])
// async clientsAlternative(@HasField('company') withCompany: boolean): Promise<ClientListModel[]> {
// 	let clients;
// 	if (withCompany) {
// 		clients = await this.clientQb.withCompany().getResult();
// 	} else {
// 		clients = await this.clientService.findAll();
// 	}
//
// 	return clients.map(client => ({
// 		id: client.id,
// 		potential: client.potential,
// 		company: withCompany ? {
// 			id: client.company?.id,
// 			name: client.company?.name,
// 		} : undefined,
// 	}));
// }
//}
