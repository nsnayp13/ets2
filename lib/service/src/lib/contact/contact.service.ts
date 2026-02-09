import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ContactRepository } from '../entity/contact.repository';
import { ContactPhoneRepository } from '../entity/contact-phone.repository';
import { ClientRepository } from '../client/client.repository';
import { ClientContactEntity } from '../entity/client-contact.entity';
import { ContactEntity } from '../entity/contact.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { ContactCreateWithClientType } from './contact.interface';

@Injectable()
export class ContactService {
	constructor(
		private readonly em: EntityManager,
		private readonly contactRepo: ContactRepository,
		private readonly contactPhoneRepo: ContactPhoneRepository,
		private readonly clientRepo: ClientRepository,
	) {}

	/**
	 * Создание контакта с привязкой к существующему клиенту (clientId обязателен).
	 */
	async create(dto: ContactCreateWithClientType): Promise<ContactEntity> {
		const { clientId, phones = [], ...rest } = dto;
		const client = await this.clientRepo.findOne({ id: clientId });
		if (!client) {
			throw new NotFoundException(`Client with id ${clientId} not found`);
		}

		const contact = this.contactRepo.create({
			name: rest.name ?? null,
			secondName: rest.secondName ?? null,
			lastName: rest.lastName ?? null,
			position: rest.position ?? null,
			enabled: rest.enabled ?? true,
		});
		await this.em.persist(contact);
		await this.em.flush();

		for (const p of phones) {
			if (p.phoneNumber != null && String(p.phoneNumber).trim() !== '') {
				const phone = this.em.create(ContactPhoneEntity, {
					contact,
					phoneNumber: String(p.phoneNumber).trim(),
					ext: p.ext ?? undefined,
				});
				await this.em.persist(phone);
			}
		}

		const clientContact = this.em.create(ClientContactEntity, {
			client,
			contact,
		});
		await this.em.persist(clientContact);
		await this.em.flush();

		return contact;
	}
}
