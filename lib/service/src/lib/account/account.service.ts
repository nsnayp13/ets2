import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountRepository } from './account.repository';
import { AccountUpdateType, AccountPatchType, AccountID } from './account.interface';
import { AccountEntity } from './account.entity';
import { UserEntity } from '../user/user.entity';
import { UserRepository } from '../user/user.repository';
import { SectionRepository } from '../section/section.repository';
import { DepartmentEntity } from '../department/department.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { DiscountEntity } from '../testEntity/discount.entity';

@Injectable()
export class AccountService {
	constructor(
		private readonly em: EntityManager,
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

	async update(id: AccountID, dto: AccountUpdateType): Promise<AccountEntity> {
		const accountEntity = await this.accountRepo.findOne(id);

		if (!accountEntity) {
			throw new NotFoundException(`Account with id ${id} not found`);
		}

		const { branchId, contractorDefaultId, ...simpleFields } = dto;

		Object.assign(accountEntity, simpleFields);

		// Обновляем связи
		if (branchId !== undefined) {
			accountEntity.branch = branchId
				? this.em.getReference(DepartmentEntity, branchId)
				: null;
		}
		if (contractorDefaultId !== undefined) {
			accountEntity.contractorDefault = contractorDefaultId
				? this.em.getReference(ContractorEntity, contractorDefaultId)
				: null;
		}

		await this.em.persistAndFlush(accountEntity);
		return accountEntity;
	}

	async patch(id: AccountID, dto: AccountPatchType): Promise<AccountEntity> {
		const accountEntity = await this.accountRepo.findOne(id);

		if (!accountEntity) {
			throw new NotFoundException(`Account with id ${id} not found`);
		}

		const { branchId, contractorDefaultId, discountId, ...simpleFields } = dto;

		Object.assign(accountEntity, simpleFields);

		// Обновляем связи
		if (branchId !== undefined) {
			accountEntity.branch = branchId
				? this.em.getReference(DepartmentEntity, branchId)
				: null;
		}
		if (contractorDefaultId !== undefined) {
			accountEntity.contractorDefault = contractorDefaultId
				? this.em.getReference(ContractorEntity, contractorDefaultId)
				: null;
		}
		if (discountId !== undefined) {
			accountEntity.discountType = discountId
				? this.em.getReference(DiscountEntity, discountId)
				: null;
		}

		await this.em.persistAndFlush(accountEntity);
		return accountEntity;
	}
}
