import { Resolver } from '@nestjs/graphql';
import { ClientService, ClientListModel } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';

@Resolver(() => ClientListModel)
@UseGuards(AuthGuard)
export class ClientResolver {
	constructor(private readonly clientService: ClientService) {}

	// @Query(() => [ClientOutput], {
	// 	name: 'clients',
	// 	description: 'Get clients with optional filtering',
	// })
	// async getClients(
	// 	@Args('filter', { type: () => ClientFilterInput, nullable: true })
	// 	filter?: ClientFilterInput,
	// ): Promise<ClientOutput[]> {
	// 	return this.clientService.findWithFilters(filter);
	// }
	//
	// @ResolveField('company', () => CompanyOutput, { nullable: true })
	// async getCompany(@Parent() client: ClientOutput) {
	// 	if (!client.companyId) return null;
	// 	return this.companyLoader.load(client.companyId);
	// }
	//
	// @ResolveField('account', () => AccountOutput, { nullable: true })
	// async getAccount(@Parent() client: ClientOutput) {
	// 	if (!client.accountId) return null;
	// 	return this.accountLoader.load(client.accountId);
	// }
	//
	// @ResolveField('contractor', () => ContractorOutput, { nullable: true })
	// async getContractor(@Parent() client: ClientOutput) {
	// 	if (!client.contractorId) return null;
	// 	return this.contractorLoader.load(client.contractorId);
	// }
	//
	// @ResolveField('responsible', () => UserOutput, { nullable: true })
	// async getResponsible(@Parent() client: ClientOutput) {
	// 	if (!client.responsibleId) return null;
	// 	return this.userLoader.load(client.responsibleId);
	// }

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
