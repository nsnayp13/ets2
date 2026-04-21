import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountRepository } from './account.repository';
import {
	AccountUpdateType,
	AccountPatchType,
	AccountCreateWithClientType,
	AccountID,
} from './account.interface';
import { AccountEntity } from './account.entity';
import { UserEntity } from '../user/user.entity';
import { UserRepository } from '../user/user.repository';
import { SectionRepository } from '../section/section.repository';
import { DepartmentEntity } from '../department/department.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { DiscountEntity } from '../testEntity/discount.entity';
import { ClientAccountEntity } from '../entity/client-account.entity';
import { ClientRepository } from '../client/client.repository';
import { ClientEntity } from '../entity/client.entity';

@Injectable()
export class AccountService {
	constructor(
		private readonly em: EntityManager,
		private readonly accountRepo: AccountRepository,
		private readonly clientRepo: ClientRepository,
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

	/**
	 * Создание аккаунта с привязкой к существующему клиенту (clientId обязателен).
	 */
	async create(dto: AccountCreateWithClientType): Promise<AccountEntity> {
		const { clientId, branchId, contractorDefaultId, ...rest } = dto;
		const client = await this.clientRepo.findOne(
			{ id: clientId },
			{ populate: ['company'] },
		);
		if (!client) {
			throw new NotFoundException(`Client with id ${clientId} not found`);
		}
		let companyId = (client as ClientEntity).company?.id ?? null;
		// Если связь не подгрузилась, но FK в строке есть (редкий рассинхрон), берём company_id из таблицы.
		if (companyId == null) {
			const rows = await this.em.getConnection().execute<{ company_id: number | null }>(
				`select company_id from cstmr.company_department where id = ? limit 1`,
				[clientId],
			);
			const row = Array.isArray(rows) ? rows[0] : rows;
			companyId = row?.company_id ?? null;
		}
		if (companyId == null) {
			throw new BadRequestException('У клиента должна быть компания (company_id пустой)');
		}

		const account = this.accountRepo.create({
			...rest,
			email: rest.email ?? null,
			phone: rest.phone ?? null,
			companyId,
		});
		if (branchId != null) {
			account.branch = this.em.getReference(DepartmentEntity, branchId);
		}
		if (contractorDefaultId != null) {
			account.contractorDefault = this.em.getReference(ContractorEntity, contractorDefaultId);
		}
		await this.em.persist(account);
		await this.em.flush();

		const clientAccount = this.em.create(ClientAccountEntity, {
			client: this.em.getReference(ClientEntity, clientId),
			account,
		});
		await this.em.persist(clientAccount);
		await this.em.flush();

		return account;
	}
}
