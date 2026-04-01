import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, UniqueConstraintViolationException, raw } from '@mikro-orm/postgresql';
import { ClientEntity } from '../entity/client.entity';
import { ClientRepository } from './client.repository';
import { AddressRepository } from '../entity/address.repository';
import { ClientQb } from './client.qb';
import { UserEntity } from '../user/user.entity';
import { ClientResponsibleMonthHistoryEntity } from './client-responsible-report/client-responsible-month-history.entity';
import { ClientResponsibleMonthHistoryRepository } from './client-responsible-report/client-responsible-month-history.repository';
import { CallEntity } from '../call/call.entity';
import { MeetingEntity } from './meeting.entity';
import { RealizationEntity } from '../realization/realization.entity';
import { RealizationService } from '../realization/realization.service';
import {
	ClientFilterWithSaleInterface,
	ClientCreateType,
	ClientUpdateType,
	ClientPatchType,
	ClientID,
} from './client.interface';
import { ClientInfoEntity } from './client-info.entity';
import { AccountEntity } from '../account/account.entity';
import { DepartmentEntity } from '../department/department.entity';
import { CompanyEntity } from '../entity/company.entity';
import { ClientTypeServiceEntity } from './client-type-service.entity';
import { TypeServiceEntity } from './type-service.entity';
import { CompanyStatusEntity } from '../company/company-status.entity';
import { ClientContractorEntity } from '../entity/client-contractor.entity';
import { ContractorEntity } from '../entity/contractor.entity';
import { ClientAccountEntity } from '../entity/client-account.entity';
import { ClientAddressEntity } from '../entity/client-address.entity';
import { ClientContactEntity } from '../entity/client-contact.entity';
import { AddressEntity } from '../entity/address.entity';
import { ContactEntity } from '../entity/contact.entity';

@Injectable()
export class ClientService {
	constructor(
		private readonly em: EntityManager,
		private clientRepo: ClientRepository,
		private addressRepo: AddressRepository,
		private clientResponsibleRepo: ClientResponsibleMonthHistoryRepository,
		private clientQb: ClientQb,
		private realizationService: RealizationService,
	) {}

	getRepo(): ClientRepository {
		return this.clientRepo;
	}

	/** persist + flush для переносов; UniqueConstraintViolation → ConflictException для API */
	private async persistMoveLink(entity: object, subject: string): Promise<void> {
		try {
			await this.em.persistAndFlush(entity);
		} catch (e) {
			if (e instanceof UniqueConstraintViolationException) {
				throw new ConflictException(
					`Перенос невозможен: конфликт данных (${subject}). Проверьте целевого клиента и отсутствие дублирующей связи.`,
				);
			}
			throw e;
		}
	}

	async findOne(id: number): Promise<ClientEntity> {
		const client = await this.clientRepo.findOne(id);
		if (!client) {
			throw new NotFoundException(`client by id ${id} not found`);
		}
		return client;
	}

	/**@deprecated moved to repository */
	async getClientByAccount(account: AccountEntity): Promise<ClientEntity> {
		// Используем новую прямую связь через ManyToMany
		return this.clientRepo.findOne(
			{ clientAccounts: { account } },
			{
				populate: ['department', 'responsible'],
			},
		);
	}

	async getCompanyDepartment(account: AccountEntity): Promise<ClientEntity | null> {
		const client = await this.getClientByAccount(account);
		return client || null;
	}

	/* Возвращает список клиентов, которые не покупали (реализации) за период, */
	async noRealizationPeriod(period: { start: Date; end: Date }) {
		const qb = this.clientQb.create().noRealizationPeriod(period);
		return qb.getResult();
	}

	async hasRealizationPeriod(period: { start: Date; end: Date }) {
		const qb = this.clientQb.create().hasRealizationPeriod(period);
		return qb.getResult();
	}

	async currentByUser(user: UserEntity): Promise<ClientEntity[]> {
		return this.clientRepo.find(
			{
				responsible: user,
			},
			{ populate: ['info'] },
		);
	}

	async firstDayMonthByUserHistory(
		user: UserEntity,
	): Promise<ClientResponsibleMonthHistoryEntity[]> {
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);
		return await this.clientResponsibleRepo.find(
			{
				user,
				period: startDate,
			},
			{ populate: ['client'] },
		);
	}

	async firstDayMonthByUser(user: UserEntity): Promise<ClientEntity[]> {
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 3, 0, 0, 0);
		return (
			await this.clientResponsibleRepo.find(
				{
					user,
					period: startDate,
				},
				{ populate: ['client'] },
			)
		).map(row => row.client);
	}

	async newByUser(user: UserEntity): Promise<ClientEntity[]> {
		const clientsAtFirstDayMonth = await this.firstDayMonthByUser(user);
		const clientsNow = await this.currentByUser(user);
		const clientsNew = clientsNow.filter(
			c => !clientsAtFirstDayMonth.find(c1 => c1.id === c.id),
		);

		return clientsNew;
	}

	async removeByUser(user: UserEntity): Promise<ClientEntity[]> {
		const clientsAtFirstDayMonth = await this.firstDayMonthByUser(user);
		const clientsNow = await this.currentByUser(user);
		const clientsRemoved = clientsAtFirstDayMonth.filter(
			c => !clientsNow.find(c1 => c1.id === c.id),
		);

		return clientsRemoved;
	}

	async callsByClients(
		clients: ClientEntity[],
		user: UserEntity,
		period: Date,
	): Promise<CallEntity[]> {
		return this.em
			.getRepository(CallEntity)
			.find({ user, dateCreate: { $gte: period }, client: { $in: clients } });
	}

	async meetingsByClients(
		clients: ClientEntity[],
		user: UserEntity,
		period: Date,
	): Promise<MeetingEntity[]> {
		return this.em
			.getRepository(MeetingEntity)
			.find({ user, dateCreate: { $gte: period }, client: { $in: clients } });
	}

	async clientsWithCalls(
		clients: ClientEntity[],
		user: UserEntity,
		period: Date,
	): Promise<ClientEntity[]> {
		if (!clients.length) {
			return [];
		}

		return this.em.getRepository(ClientEntity).find({
			id: { $in: clients.map(client => client.id) },
			calls: { user, dc: { $gte: period } },
		});
	}

	async filter(filter: ClientFilterWithSaleInterface): Promise<ClientEntity[]> {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');

		if (filter.id) {
			qb.andWhere({ id: filter.id });
		}

		if (filter.withSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withSale);
			qb.andWhere({ clientContractors: { contractor: { realizations: realQb } } });
		}

		if (filter.withoutSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withoutSale);
			qb.andWhere(
				raw([
					`not exists (${this.em
						.createQueryBuilder(RealizationEntity)
						.where({
							...{
								contractor: {
									clientContractors: { client: { id: raw('client.id') } },
								},
								...(realQb as any),
							},
						})
						.getKnexQuery()})`,
				]),
			);
		}

		return qb.getResult();
	}

	async filterSaleSum(filter: ClientFilterWithSaleInterface): Promise<ClientEntity[]> {
		const qb = this.em.createQueryBuilder(ClientEntity, 'client');

		if (filter.id) {
			qb.andWhere({ id: filter.id });
		}

		if (filter.withSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withSale);
			qb.andWhere({ clientContractors: { contractor: { realizations: realQb } } })
				.addSelect(['id', raw('sum(r2.sum)')])
				.groupBy('id');
		}

		if (filter.withoutSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withoutSale);
			qb.andWhere(
				raw([
					`not exists (${this.em
						.createQueryBuilder(RealizationEntity)
						.where({
							...{
								contractor: {
									clientContractors: { client: { id: raw('client.id') } },
								},
								...(realQb as any),
							},
						})
						.getKnexQuery()})`,
				]),
			);
		}

		return qb.getResult();
	}

	async findAll(withCompany = false): Promise<ClientEntity[]> {
		if (withCompany) {
			return this.clientRepo.findAll({
				populate: ['company'],
			});
		}
		return this.clientRepo.findAll();
	}

	async findByCompanyIds(companyIds: number[]): Promise<ClientEntity[]> {
		return this.clientRepo.find(
			{ company: { id: { $in: companyIds } } },
			{ populate: ['company'] },
		);
	}

	async create(dto: ClientCreateType): Promise<ClientEntity> {
		const company = await this.em.findOne(CompanyEntity, dto.companyId);
		if (!company) {
			throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
		}

		const department = await this.em.findOne(DepartmentEntity, dto.departmentId);
		if (!department) {
			throw new NotFoundException(`Department with ID ${dto.departmentId} not found`);
		}

		const responsible = await this.em.findOne(UserEntity, dto.responsibleId);
		if (!responsible) {
			throw new NotFoundException(`User with ID ${dto.responsibleId} not found`);
		}

		const client = this.clientRepo.create({
			company,
			department,
			responsible,
			potential: dto.potential ?? null,
		});

		await this.em.persistAndFlush(client);
		return client;
	}

	async update(id: ClientID, dto: ClientUpdateType): Promise<ClientEntity> {
		const client = await this.findOne(id);

		if (dto.companyId !== undefined) {
			const company = await this.em.findOne(CompanyEntity, dto.companyId);
			if (!company) {
				throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
			}
			client.company = company;
		}

		if (dto.departmentId !== undefined) {
			const department = await this.em.findOne(DepartmentEntity, dto.departmentId);
			if (!department) {
				throw new NotFoundException(`Department with ID ${dto.departmentId} not found`);
			}
			client.department = department;
		}

		if (dto.responsibleId !== undefined) {
			const responsible = await this.em.findOne(UserEntity, dto.responsibleId);
			if (!responsible) {
				throw new NotFoundException(`User with ID ${dto.responsibleId} not found`);
			}
			client.responsible = responsible;
		}

		if (dto.potential !== undefined) {
			client.potential = dto.potential;
		}

		await this.em.persistAndFlush(client);
		return client;
	}

	async patch(id: ClientID, dto: ClientPatchType): Promise<ClientEntity> {
		const client = await this.findOne(id);

		if (dto.companyId !== undefined) {
			const company = await this.em.findOne(CompanyEntity, dto.companyId);
			if (!company) {
				throw new NotFoundException(`Company with ID ${dto.companyId} not found`);
			}
			client.company = company;
		}

		if (dto.departmentId !== undefined) {
			const department = await this.em.findOne(DepartmentEntity, dto.departmentId);
			if (!department) {
				throw new NotFoundException(`Department with ID ${dto.departmentId} not found`);
			}
			client.department = department;
		}

		if (dto.responsibleId !== undefined) {
			const responsible = await this.em.findOne(UserEntity, dto.responsibleId);
			if (!responsible) {
				throw new NotFoundException(`User with ID ${dto.responsibleId} not found`);
			}
			client.responsible = responsible;
		}

		if (dto.potential !== undefined) {
			client.potential = dto.potential;
		}

		if (dto.statusId !== undefined) {
			if (dto.statusId === null) {
				client.status = undefined;
			} else {
				const status = await this.em.findOne(CompanyStatusEntity, dto.statusId);
				if (!status) {
					throw new NotFoundException(`CompanyStatus with ID ${dto.statusId} not found`);
				}
				client.status = status;
			}
		}

		if (dto.statusBrakComment !== undefined) {
			client.statusBrakComment = dto.statusBrakComment;
		}

		if (dto.completless !== undefined) {
			client.completless = dto.completless;
		}

		if (dto.description !== undefined) {
			client.description = dto.description;
		}

		// Обновление info через ClientInfoEntity: удаляем все строки по клиенту и создаём одну новую (избегаем дубликатов)
		if (dto.info !== undefined) {
			const infoStr =
				typeof dto.info === 'string' ? dto.info : JSON.stringify(dto.info);
			const oldInfos = await this.em.find(ClientInfoEntity, { client: { id } });
			if (oldInfos.length > 0) {
				await this.em.removeAndFlush(oldInfos);
			}
			const clientInfo = this.em.create(ClientInfoEntity, {
				client,
				info: infoStr,
				percent: 0, // TODO: calculate percent if needed
			});
			await this.em.persistAndFlush(clientInfo);
		}

		// Обновление типов сервисов
		if (dto.typeServiceIds !== undefined) {
			// Удаляем старые связи
			const oldTypeServices = await this.em.find(ClientTypeServiceEntity, {
				client: { id },
			});
			if (oldTypeServices.length > 0) {
				await this.em.removeAndFlush(oldTypeServices);
			}

			// Создаем новые связи
			if (dto.typeServiceIds.length > 0) {
				const typeServiceEntities = await this.em.find(TypeServiceEntity, {
					id: { $in: dto.typeServiceIds },
				});

				if (typeServiceEntities.length !== dto.typeServiceIds.length) {
					const foundIds = typeServiceEntities.map(ts => ts.id);
					const missingIds = dto.typeServiceIds.filter(id => !foundIds.includes(id));
					throw new NotFoundException(
						`TypeService entities with IDs [${missingIds.join(', ')}] not found`,
					);
				}

				const newTypeServices = typeServiceEntities.map(typeService =>
					this.em.create(ClientTypeServiceEntity, {
						client,
						typeService,
					}),
				);

				await this.em.persist(newTypeServices);
			}
		}

		await this.em.persistAndFlush(client);
		return client;
	}

	/**
	 * Находит последний успешный звонок для клиента
	 * Успешный звонок определяется как duration > 5
	 *
	 * @param clientId - ID клиента
	 * @returns Последний успешный звонок или null
	 */
	async findLastSuccessfulCall(clientId: number): Promise<CallEntity | null> {
		return await this.em.findOne(
			CallEntity,
			{
				client: { id: clientId },
				duration: { $gt: 5 },
			},
			{
				orderBy: { dateCreate: 'DESC' },
			},
		);
	}

	// async delete(id: ClientID): Promise<boolean> {
	// 	const client = await this.clientRepo.findOne(id);
	// 	if (!client) {
	// 		return false;
	// 	}
	// 	await this.em.removeAndFlush(client);
	// 	return true;
	// }

	/**
	 * Перепривязка контрагента к клиенту
	 *
	 * @description Создает или обновляет связь между контрагентом и клиентом.
	 * Если связь уже существует, обновляет её. Если нет - создает новую.
	 *
	 * @param contractorId - ID контрагента
	 * @param clientId - ID клиента
	 * @returns Promise<{ id: number; contractorId: number; clientId: number }> - Созданная или обновленная связь
	 * @throws NotFoundException если контрагент или клиент не найдены
	 */
	async moveContractorToClient(
		contractorId: number,
		clientId: number,
	): Promise<{ id: number; contractorId: number; clientId: number }> {
		// Проверяем существование контрагента
		const contractor = await this.em.findOne(ContractorEntity, { id: contractorId });
		if (!contractor) {
			throw new NotFoundException(`Contractor with ID ${contractorId} not found`);
		}

		// Проверяем существование клиента
		const client = await this.findOne(clientId);

		// Ищем существующую связь по контрагенту (может быть только одна связь на контрагента)
		const existingLink = await this.em.findOne(
			ClientContractorEntity,
			{
				contractor: { id: contractorId },
			},
			{
				populate: ['client', 'contractor'],
			},
		);

		if (existingLink) {
			// Обновляем существующую связь на нового клиента
			existingLink.client = client;
			await this.persistMoveLink(existingLink, 'контрагент');

			// Проверяем, что связь обновилась
			await this.em.refresh(existingLink);

			return {
				id: existingLink.id,
				contractorId: contractorId,
				clientId: clientId,
			};
		} else {
			// Создаем новую связь
			const newLink = this.em.create(ClientContractorEntity, {
				contractor,
				client,
			});

			await this.persistMoveLink(newLink, 'контрагент');

			// Проверяем, что связь создалась
			await this.em.refresh(newLink, { populate: ['contractor', 'client'] });

			return {
				id: newLink.id,
				contractorId: contractorId,
				clientId: clientId,
			};
		}
	}

	async moveAccountToClient(
		accountId: number,
		clientId: number,
	): Promise<{ id: number; accountId: number; clientId: number }> {
		const account = await this.em.findOne(AccountEntity, { id: accountId });
		if (!account) {
			throw new NotFoundException(`Account with ID ${accountId} not found`);
		}

		const client = await this.findOne(clientId);
		const existingLink = await this.em.findOne(
			ClientAccountEntity,
			{ account: { id: accountId } },
			{ populate: ['client', 'account'] },
		);

		if (existingLink) {
			existingLink.client = client;
			await this.persistMoveLink(existingLink, 'регистрация (аккаунт)');
			await this.em.refresh(existingLink);
			return {
				id: existingLink.id,
				accountId,
				clientId,
			};
		}

		const newLink = this.em.create(ClientAccountEntity, { account, client });
		await this.persistMoveLink(newLink, 'регистрация (аккаунт)');
		await this.em.refresh(newLink, { populate: ['account', 'client'] });
		return {
			id: newLink.id,
			accountId,
			clientId,
		};
	}

	async moveAddressToClient(
		addressId: number,
		clientId: number,
	): Promise<{ id: number; addressId: number; clientId: number }> {
		const addressPk = String(addressId);
		const address = await this.em.findOne(AddressEntity, { id: addressPk });
		if (!address) {
			throw new NotFoundException(`Address with ID ${addressId} not found`);
		}

		const client = await this.findOne(clientId);
		const existingLink = await this.em.findOne(
			ClientAddressEntity,
			{ address: { id: addressPk } },
			{ populate: ['client', 'address'] },
		);

		if (existingLink) {
			existingLink.client = client;
			await this.persistMoveLink(existingLink, 'адрес');
			await this.em.refresh(existingLink);
			return {
				id: Number(existingLink.id),
				addressId,
				clientId,
			};
		}

		const newLink = this.em.create(ClientAddressEntity, { address, client });
		await this.persistMoveLink(newLink, 'адрес');
		await this.em.refresh(newLink, { populate: ['address', 'client'] });
		return {
			id: Number(newLink.id),
			addressId,
			clientId,
		};
	}

	async moveContactToClient(
		contactId: number,
		clientId: number,
	): Promise<{ id: number; contactId: number; clientId: number }> {
		const contact = await this.em.findOne(ContactEntity, { id: contactId });
		if (!contact) {
			throw new NotFoundException(`Contact with ID ${contactId} not found`);
		}

		const client = await this.findOne(clientId);
		const existingLink = await this.em.findOne(
			ClientContactEntity,
			{ contact: { id: contactId } },
			{ populate: ['client', 'contact'] },
		);

		if (existingLink) {
			existingLink.client = client;
			await this.persistMoveLink(existingLink, 'контакт');
			await this.em.refresh(existingLink);
			return {
				id: Number(existingLink.id),
				contactId,
				clientId,
			};
		}

		const newLink = this.em.create(ClientContactEntity, { contact, client });
		await this.persistMoveLink(newLink, 'контакт');
		await this.em.refresh(newLink, { populate: ['contact', 'client'] });
		return {
			id: Number(newLink.id),
			contactId,
			clientId,
		};
	}
}
