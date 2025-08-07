import { Resolver, Query } from '@nestjs/graphql';
import { ClientService, ClientListModel, ClientQb } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';
import { ResolveFields } from '../decorators/context.decorator';

@Resolver(() => ClientListModel)
@UseGuards(AuthGuard)
export class ClientResolver {
	constructor(
		private readonly clientService: ClientService,
		private readonly clientQb: ClientQb,
	) {}

	@Query(() => [ClientListModel])
	async clients(@ResolveFields() fields: string[]): Promise<ClientListModel[]> {
		const withCompany = fields.includes('company');

		let clients;
		if (withCompany) {
			clients = await this.clientQb.withCompany().getResult();
		} else {
			clients = await this.clientService.findAll();
		}

		return clients.map(client => ({
			id: client.id,
			potential: client.potential,
			company: withCompany
				? {
						id: client.company?.id,
						name: client.company?.name,
					}
				: undefined,
		}));
	}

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
