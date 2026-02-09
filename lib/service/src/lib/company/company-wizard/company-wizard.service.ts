import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { CompanyEntity } from '../../entity/company.entity';
import { CompanyRepository } from '../company.repository';
import { ClientEntity } from '../../entity/client.entity';
import { ClientRepository } from '../../client/client.repository';
import { DepartmentEntity } from '../../department/department.entity';
import { UserEntity } from '../../user/user.entity';
import { CompanyStatusEntity } from '../company-status.entity';
import { ContractorEntity } from '../../entity/contractor.entity';
import { ContractorService } from '../../client/contractor/contractor.service';
import { AccountRepository } from '../../account/account.repository';
import { ClientAccountEntity } from '../../entity/client-account.entity';
import { ClientContractorEntity } from '../../entity/client-contractor.entity';
import { ClientTypeServiceEntity } from '../../client/client-type-service.entity';
import { TypeServiceEntity } from '../../client/type-service.entity';
import { ContactRepository } from '../../entity/contact.repository';
import { ContactPhoneEntity } from '../../entity/contact-phone.entity';
import { ClientContactEntity } from '../../entity/client-contact.entity';
import { ClientHistoryEntity } from '../../client/client-history.entity';
import { CompanyWizardData } from './company-wizard-data.type';
import { ContractorCreateType } from '../../client/contractor/contractor.types';
import { AccountEntity } from '../../account/account.entity';

@Injectable()
export class CompanyWizardService {
	constructor(
		private readonly em: EntityManager,
		private readonly companyRepo: CompanyRepository,
		private readonly clientRepo: ClientRepository,
		private readonly contractorService: ContractorService,
		private readonly accountRepo: AccountRepository,
		private readonly contactRepo: ContactRepository,
	) {}

	/**
	 * Основной метод создания компании через wizard
	 */
	async createWizard(data: CompanyWizardData): Promise<CompanyEntity> {
		if (!data.departmentId) {
			throw new BadRequestException('departmentId обязателен для создания компании');
		}

		if (!data.responsibleId) {
			throw new BadRequestException('responsibleId обязателен для создания компании');
		}

		if (!data.companyName) {
			throw new BadRequestException('companyName обязателен для создания компании');
		}
		const department = await this.em.findOne(DepartmentEntity, data.departmentId);
		if (!department) {
			throw new NotFoundException(`Department with ID ${data.departmentId} not found`);
		}

		const responsible = await this.em.findOne(UserEntity, data.responsibleId);
		if (!responsible) {
			throw new NotFoundException(`User with ID ${data.responsibleId} not found`);
		}
		const companyStatus = await this.em.findOne(CompanyStatusEntity, 1);
		if (!companyStatus) {
			throw new NotFoundException('CompanyStatus with ID 1 not found');
		}

		// 1. Создаем Company отдельно с названием из data
		const company = await this.createCompany(data.companyName, companyStatus);

		// 4. Создаем Client со статусом
		const client = await this.createClient(company, department, responsible, companyStatus);

		// 5. Создаем связи ClientTypeService (если есть typeServiceIds)
		if (data.typeServiceIds && data.typeServiceIds.length > 0) {
			await this.createClientTypeServices(client, data.typeServiceIds);
		}

		// 6. Создаем Contractor и связываем с Client
		const contractor = await this.createAndLinkContractor(client, data);

		// 7. Account: либо связываем существующий (accountId), либо создаём новый (email)
		if (data.accountId) {
			await this.linkExistingAccountToClient(client, company, data);
		} else if (data.email) {
			await this.createAccountAndLinkToClient(client, company, data);
		}

		// 8. Создаем Contact и связываем с Client (если есть contactName и phone)
		if (data.contactName && data.phone) {
			await this.createContactAndLinkToClient(client, data);
		}

		// 9. Создаем запись в истории клиента
		await this.createClientHistory(client, responsible);

		// Сохраняем все изменения
		await this.em.flush();
		await this.em.clear();

		const com = await this.em.getRepository(CompanyEntity).findOne(company.id);
		contractor.companyId = company.id;
		this.em.persist(contractor);
		await this.em.flush();

		return com;
	}

	/**
	 * Связывание существующего account с созданным client (без создания нового account)
	 */
	private async linkExistingAccountToClient(
		client: ClientEntity,
		company: CompanyEntity,
		data: CompanyWizardData,
	): Promise<void> {
		const accountId = data.accountId;
		if (!accountId) {
			throw new BadRequestException('accountId обязателен для связывания существующего аккаунта');
		}

		const account = await this.accountRepo.findOne(
			{ id: accountId },
			{ populate: ['clientAccount'] },
		);
		if (!account) {
			throw new NotFoundException(`Account with ID ${accountId} not found`);
		}

		// Аккаунт из лида ожидается "сиротский" (без clientAccount).
		if (account.clientAccount) {
			throw new BadRequestException('Аккаунт уже привязан к клиенту');
		}

		// Переносим account под созданную компанию и при необходимости обновляем настройки
		account.companyId = company.id;

		// openSite влияет на active/maxHitCount так же, как при создании нового аккаунта
		const openSite = data.openSite ?? true;
		account.active = openSite;
		account.maxHitCount = openSite ? 100 : null;

		if (data.sourceId != null) account.sourceId = data.sourceId;
		if (data.contactName) account.name = data.contactName;

		// Создаем связь ClientAccount
		const clientAccount = this.em.create(ClientAccountEntity, {
			client,
			account: account as AccountEntity,
		});
		await this.em.persist(clientAccount);
	}

	/**
	 * Создание контрагента через SOAP
	 */
	private async createContractor(data: CompanyWizardData): Promise<ContractorEntity> {
		if (!data.departmentId) {
			throw new BadRequestException('departmentId обязателен для создания контрагента');
		}

		let contractorInput: ContractorCreateType & { address?: string | null };

		if (data.clientType === 'private') {
			// Для частного лица: typeId = 3, firstName = contractorFirstName, lastName = contractorLastName
			if (!data.contractorFirstName || !data.contractorLastName) {
				throw new BadRequestException('Для частного лица необходимо указать имя и фамилию');
			}

			contractorInput = {
				typeId: 3,
				firstName: data.contractorFirstName,
				lastName: data.contractorLastName,
				title: `ЧЛ ${data.contractorLastName} ${data.contractorFirstName}`,
			};
		} else if (data.clientType === 'legal') {
			// Для юридического лица: typeId из selectedContractor.type.id (или 1 по умолчанию)
			if (!data.selectedContractor) {
				throw new BadRequestException(
					'Для юридического лица необходимо выбрать контрагента',
				);
			}

			// Если у selectedContractor есть id, значит контрагент уже в БД - загружаем его для получения typeId
			let typeId = 1; // По умолчанию юридическое лицо
			if (data.selectedContractor.id) {
				const existingContractor = await this.contractorService.findOne({
					id: data.selectedContractor.id,
				});
				await this.em.populate(existingContractor, ['type']);
				typeId = existingContractor.type.id;
			} else if (data.selectedContractor.typeId) {
				// Если typeId передан напрямую в selectedContractor
				typeId = data.selectedContractor.typeId;
			}

			contractorInput = {
				typeId: typeId,
				title: data.selectedContractor.title || null,
				inn: data.selectedContractor.inn || null,
				kpp: data.selectedContractor.kpp || null,
				fullName: data.selectedContractor.fullName || null,
				address: data.selectedContractor.address ?? null,
			};
		} else {
			throw new BadRequestException('Необходимо указать тип клиента');
		}

		return await this.contractorService.createContractorViaSoap(
			contractorInput,
			data.departmentId,
		);
	}

	/**
	 * Создание компании с указанным названием
	 */
	private async createCompany(
		companyName: string,
		status: CompanyStatusEntity,
	): Promise<CompanyEntity> {
		const company = this.companyRepo.create({
			name: companyName,
			active: true,
			status,
		});
		await this.em.persist(company);
		return company;
	}

	/**
	 * Создание клиента
	 */
	private async createClient(
		company: CompanyEntity,
		department: DepartmentEntity,
		responsible: UserEntity,
		status: CompanyStatusEntity,
	): Promise<ClientEntity> {
		// Создаем клиента напрямую, чтобы установить статус до flush
		const client = this.clientRepo.create({
			company,
			department,
			responsible,
			status, // Устанавливаем статус сразу при создании
		});
		// Только persist, flush будет в конце
		await this.em.persist(client);

		return client;
	}

	/**
	 * Создание Contractor и связывание с Client.
	 * Если передан selectedContractor с id (контрагент уже в БД) — только создаём связь Client–Contractor.
	 */
	private async createAndLinkContractor(
		client: ClientEntity,
		data: CompanyWizardData,
	): Promise<ContractorEntity> {
		let contractor: ContractorEntity;

		if (data.clientType === 'legal' && data.selectedContractor?.id) {
			const existingContractor = await this.contractorService.findOne({
				id: data.selectedContractor.id,
			});
			if (!existingContractor) {
				throw new NotFoundException(
					`Contractor with ID ${data.selectedContractor.id} not found`,
				);
			}
			contractor = existingContractor;
		} else {
			contractor = await this.createContractor(data);
			await this.em.persist(contractor);
		}

		// Создаем связь ClientContractor
		const clientContractor = this.em.create(ClientContractorEntity, {
			client,
			contractor,
		});
		await this.em.persist(clientContractor);

		return contractor;
	}

	/**
	 * Создание Account и связывание с Client
	 */
	private async createAccountAndLinkToClient(
		client: ClientEntity,
		company: CompanyEntity,
		data: CompanyWizardData,
	): Promise<void> {
		if (!data.email) {
			throw new BadRequestException('email обязателен для создания аккаунта');
		}

		// Если openSite === true: active = true, maxHitCount = 100
		// Если openSite === false: active = false, maxHitCount не передается
		const openSite = data.openSite ?? true;

		const accountData: {
			email: string;
			name: string | null;
			phone: string | null;
			sourceId: number | null;
			active: boolean;
			maxHitCount?: number;
		} = {
			email: data.email,
			name: data.contactName || null,
			phone: data.phone || null,
			sourceId: data.sourceId || null,
			active: openSite,
		};

		if (openSite) {
			accountData.maxHitCount = 100;
		}

		const account = this.accountRepo.create(accountData);
		await this.em.persist(account);

		// Устанавливаем companyId
		account.companyId = company.id;

		// Создаем связь ClientAccount
		const clientAccount = this.em.create(ClientAccountEntity, {
			client: client,
			account: account,
		});
		await this.em.persist(clientAccount);
	}

	/**
	 * Создание Contact и связывание с Client
	 */
	private async createContactAndLinkToClient(
		client: ClientEntity,
		data: CompanyWizardData,
	): Promise<void> {
		// Создаем Contact
		const contact = this.contactRepo.create({
			name: data.contactName || null,
		});
		await this.em.persist(contact);

		// Создаем ContactPhone
		if (data.phone) {
			const contactPhone = this.em.create(ContactPhoneEntity, {
				contact: contact,
				phoneNumber: data.phone,
			});
			await this.em.persist(contactPhone);
		}

		// Создаем связь ClientContact
		const clientContact = this.em.create(ClientContactEntity, {
			client: client,
			contact: contact,
		});
		await this.em.persist(clientContact);
	}

	/**
	 * Создание связей ClientTypeService
	 */
	private async createClientTypeServices(
		client: ClientEntity,
		typeServiceIds: number[],
	): Promise<void> {
		for (const typeServiceId of typeServiceIds) {
			const typeService = await this.em.findOne(TypeServiceEntity, typeServiceId);
			if (!typeService) {
				throw new NotFoundException(`TypeService with ID ${typeServiceId} not found`);
			}

			const clientTypeService = this.em.create(ClientTypeServiceEntity, {
				client: client,
				typeService: typeService,
			});
			await this.em.persist(clientTypeService);
		}
	}

	/**
	 * Создание записи в истории клиента
	 */
	private async createClientHistory(
		client: ClientEntity,
		responsible: UserEntity,
	): Promise<void> {
		// user_id в БД NOT NULL; user = ответственный из формы (responsibleId) — тот, кто создал запись
		const history = this.em.create(ClientHistoryEntity, {
			client: client,
			responsible: responsible,
			user: responsible,
			comment: 'Создан через wizard',
		});
		await this.em.persist(history);
	}
}
