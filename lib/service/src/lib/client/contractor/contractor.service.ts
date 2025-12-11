import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { EntityManager, EntityRepository, raw } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ContractorEntity } from '../../entity/contractor.entity';
import { AddressEntity } from '../../entity/address.entity';
import { ContactPhoneEntity } from '../../entity/contact-phone.entity';
import { ContactEntity } from '../../entity/contact.entity';
import { RealizationEntity } from '../../realization/realization.entity';
import { RealizationService } from '../../realization/realization.service';
import {
	ContractorFilterInterface,
	ContractorSearchType,
	ContractorSearchResult,
} from '../contractor.interface';
import { ContractorRepository } from './contractor.repository';
import { DadataService } from '../../dadata/dadata.service';
import { ContractorCreateType } from './contractor.types';
import { Contractor1cService } from './contractor-1c.service';

@Injectable()
export class ContractorService {
	private readonly logger = new Logger(ContractorService.name);

	constructor(
		private em: EntityManager,
		@InjectRepository(ContractorEntity)
		private contractorRepo: EntityRepository<ContractorEntity>,
		@InjectRepository(AddressEntity) private addressRepo: EntityRepository<AddressEntity>,
		@InjectRepository(ContactPhoneEntity)
		private phoneRepo: EntityRepository<ContactPhoneEntity>,
		@InjectRepository(ContactEntity) private contactRepo: EntityRepository<ContactEntity>,
		private realizationService: RealizationService,
		private dadataService: DadataService,
		private contractor1cService: Contractor1cService,
	) {}

	getRepo(): EntityRepository<ContractorEntity> {
		return this.contractorRepo;
	}

	async findOne(filter: {
		id?: number;
		code1c?: string;
		uid1c?: string;
	}): Promise<ContractorEntity> {
		const contractor = await this.contractorRepo.findOne(filter);
		if (!contractor) {
			throw new NotFoundException(`contractor by filter not found`);
		}
		return contractor;
	}

	async getAddresses(contractor: ContractorEntity): Promise<AddressEntity[]> {
		return this.addressRepo.find({
			clientAddress: { client: { clientContractors: { contractor } } },
		});
	}

	async getPhones(contractor: ContractorEntity): Promise<ContactPhoneEntity[]> {
		return this.phoneRepo.find({
			contact: { clientContact: { client: { clientContractors: { contractor } } } },
		});
	}

	async getContactsHasPhones(contractor: ContractorEntity): Promise<ContactEntity[]> {
		return this.contactRepo.find(
			{
				clientContact: {
					contact: { enabled: true, phones: { $ne: null } },
					client: { clientContractors: { contractor } },
				},
			},
			{ populate: ['phones'] },
		);
	}

	async getContacts(contractor: ContractorEntity): Promise<ContactEntity[]> {
		return this.contactRepo.find(
			{ clientContact: { client: { clientContractors: { contractor } } } },
			{ populate: ['phones'] },
		);
	}

	async filter(filter: ContractorFilterInterface): Promise<ContractorEntity[]> {
		const qb = this.em.createQueryBuilder(ContractorEntity, 'contractor');

		if (filter.id) {
			qb.andWhere({ id: filter.id });
		}
		if (filter.inn) {
			qb.andWhere({ inn: filter.inn });
		}

		if (filter.withSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withSale);
			qb.andWhere({ realizations: realQb });
			// .addSelect(['id', raw('sum(r2.sum)')])
			// .groupBy('id');
		}

		if (filter.withoutSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withoutSale);
			qb.andWhere(
				raw([
					`not exists (${this.em
						.createQueryBuilder(RealizationEntity)
						.where({
							...{ contractor: { id: raw('contractor.id') }, ...(realQb as any) },
						})
						.getKnexQuery()})`,
				]),
			);
		}

		return qb.getResult();

		// const qb2 = this.em.createQueryBuilder(ContractorEntity, 'contractor');
		// qb2.where({ id: { $in: idsSum.map(i => i.id) } });
		//
		// const res = await qb2.execute();
	}

	/**
	 * Поиск контрагентов в БД и/или через dadata API
	 *
	 * @description Ищет контрагентов сначала в БД по ИНН и названию.
	 * Если ничего не найдено и включен флаг dadata, делает запрос в dadata API.
	 *
	 * @param search - Параметры поиска (searchQuery, dadata)
	 * @returns Результат поиска с контрагентами из БД и/или dadata
	 */
	async search(search: ContractorSearchType): Promise<ContractorSearchResult> {
		const result: ContractorSearchResult = {
			dbContractors: [],
			dadataContractors: [],
		};

		// Поиск в БД
		if (search.searchQuery) {
			const contractorRepository = this.em.getRepository(
				ContractorEntity,
			) as unknown as ContractorRepository;
			const dbContractors = await contractorRepository.searchByInnAndTitle(
				search.searchQuery,
			);

			// Популируем связи для контрагентов из БД
			await this.em.populate(dbContractors, ['type']);

			result.dbContractors = dbContractors;
		}

		// Если ничего не найдено в БД и включен поиск через dadata
		if (result.dbContractors.length === 0 && search.dadata && search.searchQuery) {
			result.dadataContractors = await this.dadataService.searchContractors(
				search.searchQuery,
			);
		}

		return result;
	}

	/**
	 * Создание нового контрагента с интеграцией в 1С
	 *
	 * @description Создает контрагента в БД, затем создает партнера и контрагента в 1С,
	 * сохраняет refKey в поле uid1c. Возвращает контрагента с загруженными связями.
	 *
	 * @param input - Данные для создания контрагента (ContractorCreateType)
	 * @returns Promise<ContractorEntity> - Созданный контрагент с uid1c и загруженными связями
	 * @throws NotFoundException если не найден тип контрагента
	 * @throws BadRequestException если ошибка при создании в 1С
	 */
	async createWith1c(input: ContractorCreateType): Promise<ContractorEntity> {
		const contractorRepository = this.em.getRepository(
			ContractorEntity,
		) as unknown as ContractorRepository;

		let contractor: ContractorEntity;

		try {
			// 1. Создаем контрагента в БД через репозиторий
			contractor = await contractorRepository.createContractor(this.em, input);
		} catch (error) {
			if (error instanceof NotFoundException) {
				throw error; // Пробрасываем NotFoundException как есть
			}
			// Обрабатываем другие ошибки БД (constraint violations, connection errors и т.д.)
			const errorMessage = error instanceof Error ? error.message : String(error);
			throw new BadRequestException(`Ошибка при создании контрагента в БД: ${errorMessage}`);
		}

		// 2. Популируем связи для работы с 1С
		await this.em.populate(contractor, ['type']);

		// Проверяем, что type загружен
		if (!contractor.type) {
			throw new NotFoundException(
				`ContractorType не загружен для контрагента ${contractor.id}`,
			);
		}

		let refKey: string;
		try {
			// 3. Создаем партнера и контрагента в 1С
			refKey = await this.contractor1cService.createContractorWithPartner(contractor);
		} catch (error) {
			// Ошибка уже обработана в Contractor1cService с указанием этапа
			// Логируем для контекста, что контрагент создан в БД, но не в 1С
			this.logger.error(
				`Контрагент ${contractor.id} создан в БД, но не создан в 1С. Ошибка: ${error instanceof Error ? error.message : String(error)}`,
			);
			throw error;
		}

		try {
			// 4. Обновляем uid1c через репозиторий
			const updatedContractor = await contractorRepository.updateUid1c(
				this.em,
				contractor.id,
				refKey,
			);

			// 5. Популируем связи для возврата
			await this.em.populate(updatedContractor, ['type']);

			return updatedContractor;
		} catch (error) {
			// Если не удалось обновить uid1c, но контрагент уже создан в БД и в 1С
			// Это критическая ситуация - контрагент в БД и в 1С, но uid1c не сохранен
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.logger.error(
				`КРИТИЧЕСКАЯ ОШИБКА: Контрагент ${contractor.id} создан в БД и в 1С (refKey: ${refKey}), но не удалось сохранить uid1c: ${errorMessage}`,
			);
			throw new BadRequestException(
				`Контрагент создан в БД и в 1С (refKey: ${refKey}), но не удалось сохранить uid1c: ${errorMessage}`,
			);
		}
	}

	/**
	 * Создание нового контрагента (без интеграции в 1С)
	 *
	 * @description Создает контрагента в БД. Загружает тип контрагента если передан typeId.
	 * Используется для внутренних целей, для создания с 1С используйте createWith1c.
	 *
	 * @param input - Данные для создания контрагента (ContractorCreateType)
	 * @returns Promise<ContractorEntity> - Созданный контрагент
	 */
	async create(input: ContractorCreateType): Promise<ContractorEntity> {
		const contractorRepository = this.em.getRepository(
			ContractorEntity,
		) as unknown as ContractorRepository;

		const contractor = await contractorRepository.createContractor(this.em, input);
		await this.em.populate(contractor, ['type']);

		return contractor;
	}
}
