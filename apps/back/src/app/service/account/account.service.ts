import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository, raw, sql } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { AccountEntity } from './account.entity';

@Injectable()
export class AccountService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
		private readonly orm: MikroORM,
	) {}

	async search(query: string) {
		return this.em
			.createQueryBuilder(AccountEntity, 'account')
			.where(raw(`account.id::text LIKE '%${query}%'`));
	}
}
