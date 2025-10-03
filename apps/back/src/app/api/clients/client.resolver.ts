import { Args, Info, Query, Resolver } from '@nestjs/graphql';
import { ClientService, Preloadable, DataPreloaderService, RelationType } from '@ets/service';
import { ClientFilterInput } from './model/client-filter-input.model';
import { ClientListModel } from './model/client.model';
import { CompanyLoader } from '../../services/company.loader';
import { AccountLoader } from '../../services/account.loader';
import { ContractorLoader } from '../../services/contractor.loader';
import { UserLoader } from '../../services/user.loader';
import { ClientOutput } from './model/client-output.model';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { GraphQLResolveInfo } from 'graphql';

@Resolver(() => ClientListModel)
@UseGuards(AuthGuard)
export class ClientResolver {
	@Preloadable('company')
	private readonly companyLoader: CompanyLoader;

	// accounts: OneToMany (через связку), ключ — id клиента
	@Preloadable('account', 'Client', { relationType: RelationType.OneToMany })
	private readonly accountLoader: AccountLoader;

	// contractors: OneToMany (через связку), ключ — id клиента
	@Preloadable('contractor', 'Client', { relationType: RelationType.OneToMany })
	private readonly contractorLoader: ContractorLoader;

	@Preloadable('responsible')
	private readonly userLoader: UserLoader;

	constructor(
		private readonly clientService: ClientService,
		private readonly dataPreloader: DataPreloaderService,
		companyLoader: CompanyLoader,
		accountLoader: AccountLoader,
		contractorLoader: ContractorLoader,
		userLoader: UserLoader,
	) {
		this.companyLoader = companyLoader;
		this.accountLoader = accountLoader;
		this.contractorLoader = contractorLoader;
		this.userLoader = userLoader;

		this.dataPreloader.init(this);
	}

	@Query(() => [ClientOutput], {
		name: 'clients',
		description: 'Get clients with optional filtering',
	})
	async clients(
		@Args('filter', { type: () => ClientFilterInput, nullable: true })
		rawFilter?: Record<string, any>,
		@Info() info?: GraphQLResolveInfo,
	): Promise<ClientOutput[]> {
		const filter = rawFilter as ClientFilterInput;
		const clients = await this.clientService.findWithFilters(filter);

		await this.dataPreloader.preloadForEntities('Client', clients, info);

		// @ts-expect-error - GraphQL resolvers will handle the conversion from Collection to array
		return clients;
	}

	// сейчас стоит задача
	// 	В clientResolver сделать метод clients в фильтром
	// {ids?:number[], departmentIds?:number[], responsibleIds?:number[]} - поля необязательные
	// Добавить в него resolveField для account?, contractor?, company?, responsible? которые будут батчиться через даталоадеры
	// Обновить AccountResolver, CompanyResolver, ContractorResolver, UserResolver если требуется или их нет.

	// В итоге должно быть что-то вроде:

	// query {
	//  clients(ids:[1,2,3]) {   // фильтр с необязательными полями, если не задан, то все clients
	//  id,
	//  company{id, name}   // если resolver и модель уже есть тогда все поля что в модели уже есть
	//  responsible:{id, name,last_name,active} // если resolver и модель уже есть тогда все поля что в модели уже есть
	//  account:{id, email} // если resolver и модель уже есть тогда все поля что в модели уже есть
	//  contractor:{id, inn, title} // если resolver и модель уже есть тогда все поля что в модели уже есть
	//  }
	// }

	// Стили именования типов:
	// ClientFilterInput - фильтр для поиска клиентов
	// ClientCreateInput - данные для создания клиента
	// ClientUpdateInput - данные для обновления клиента
	// ClientOutput - основная модель клиента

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
}
