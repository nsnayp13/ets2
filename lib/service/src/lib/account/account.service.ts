import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository, raw } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { AccountEntity } from './account.entity';
import { DepartmentEntity } from '../entity/department.entity';
import { UserEntity } from '../user/user.entity';

@Injectable()
export class AccountService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
		@InjectRepository(DepartmentEntity)
		private readonly departmentRepo: EntityRepository<DepartmentEntity>,
		@InjectRepository(UserEntity)
		private readonly userRepo: EntityRepository<UserEntity>,
		private readonly orm: MikroORM,
	) {}

	async search(query: string) {
		return this.em
			.createQueryBuilder(AccountEntity, 'account')
			.where(raw(`account.id::text LIKE '${query}%'`));
	}

	async findById(id: number): Promise<AccountEntity | null> {
		return this.em.findOne(AccountEntity, { id });
	}

	async assignResponsible(accountId: number): Promise<UserEntity> {
		const account = await this.accountRepo.findOne(accountId, {
			populate: ['branch'],
		});

		if (!account) {
			throw new Error(`Account with id ${accountId} not found`);
		}

		if (!account.branch) {
			throw new Error(`Account ${accountId} has no branch assigned`);
		}

		const branch = account.branch;

		if (branch.id === 1) {
			return this.getRandomMoscowManager();
		}

		const department = await this.departmentRepo.findOne(
			{
				partner: branch,
			},
			{
				populate: ['userHead'],
			},
		);

		if (!department) {
			throw new Error(`Department not found for branch ${branch.id}`);
		}

		if (!department.userHead) {
			throw new Error(`Department ${department.id} has no head user`);
		}

		return department.userHead;
	}

	private async getRandomMoscowManager(): Promise<UserEntity> {
		const moscowManagerIds = [101, 158];
		const randomIndex = Math.floor(Math.random() * moscowManagerIds.length);
		const managerId = moscowManagerIds[randomIndex];

		const manager = await this.userRepo.findOne(managerId);

		if (!manager) {
			throw new Error(`Moscow manager with id ${managerId} not found`);
		}

		return manager;
	}
}
