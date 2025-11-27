import { Injectable, NotFoundException } from '@nestjs/common';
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

@Injectable()
export class ContractorService {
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
			) as ContractorRepository;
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
}
