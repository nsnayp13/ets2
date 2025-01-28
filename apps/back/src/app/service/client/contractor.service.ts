import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ContractorEntity } from '../entity/contractor.entity';
import { AddressEntity } from '../entity/address.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { ContactEntity } from '../entity/contact.entity';

@Injectable()
export class ContractorService {
	constructor(
		@InjectRepository(ContractorEntity)
		private contractorRepo: EntityRepository<ContractorEntity>,
		@InjectRepository(AddressEntity) private addressRepo: EntityRepository<AddressEntity>,
		@InjectRepository(ContactPhoneEntity)
		private phoneRepo: EntityRepository<ContactPhoneEntity>,
		@InjectRepository(ContactEntity) private contactRepo: EntityRepository<ContactEntity>,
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
}
