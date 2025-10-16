import { Injectable } from '@nestjs/common';
import { AccountRepository } from './account.repository';
import { UserEntity } from '../user/user.entity';
import { UserRepository } from '../user/user.repository';
import { SectionRepository } from '../section/section.repository';

@Injectable()
export class AccountService {
	constructor(
		private readonly accountRepo: AccountRepository,
		private readonly sectionRepository: SectionRepository,
		private readonly userRepo: UserRepository,
	) {}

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

		const department = await this.sectionRepository.findOne(
			{
				department: branch,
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
