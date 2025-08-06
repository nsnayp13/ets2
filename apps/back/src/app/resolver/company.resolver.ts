import { Resolver, Query, ResolveField, Parent } from '@nestjs/graphql';
import { CompanyService, CompanyListModel, ClientListModel } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';

@Resolver(() => CompanyListModel)
@UseGuards(AuthGuard)
export class CompanyResolver {
	constructor(private readonly companyService: CompanyService) {}

	@Query(() => [CompanyListModel])
	async companies(): Promise<CompanyListModel[]> {
		const companies = await this.companyService.findAll();
		return companies.map(company => ({
			id: company.id,
			name: company.name,
			// clients будет загружен через @ResolveField если запрошен
		}));
	}

	@ResolveField(() => [ClientListModel], { nullable: true })
	async clients(@Parent() company: CompanyListModel): Promise<ClientListModel[]> {
		// Загружаем клиентов компании напрямую
		const clients = await this.companyService.findClientsByCompanyId(company.id);
		return clients.map(client => ({
			id: client.id,
			potential: client.potential,
		}));
	}
}
