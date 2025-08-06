import { Injectable } from '@nestjs/common';
import { EntityManager, QueryBuilder } from '@mikro-orm/postgresql';
import { CompanyEntity } from '../entity/company.entity';

@Injectable()
export class CompanyQb {
	constructor(private readonly em: EntityManager) {}

	withClients(): QueryBuilder<CompanyEntity> {
		return this.em
			.createQueryBuilder(CompanyEntity, 'company')
			.leftJoinAndSelect('company.client', 'client');
	}

	where(conditions: any): QueryBuilder<CompanyEntity> {
		return this.em.createQueryBuilder(CompanyEntity, 'company').where(conditions);
	}
}
