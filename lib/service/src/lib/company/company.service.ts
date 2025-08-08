import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { CompanyEntity } from '../entity/company.entity';
import { ClientEntity } from '../entity/client.entity';

@Injectable()
export class CompanyService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(CompanyEntity) private companyRepo: EntityRepository<CompanyEntity>,
	) {}

	async findAll(): Promise<CompanyEntity[]> {
		return this.companyRepo.findAll();
	}

	async findByIds(ids: number[]): Promise<CompanyEntity[]> {
		return this.companyRepo.find({ id: { $in: ids } });
	}

	async findClientsByCompanyId(companyId: number): Promise<ClientEntity[]> {
		return this.em.find(ClientEntity, { company: { id: companyId } });
	}
}
