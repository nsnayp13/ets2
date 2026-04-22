import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ContactRepository } from '../entity/contact.repository';
import { ContactPhoneRepository } from '../entity/contact-phone.repository';
import { ClientRepository } from '../client/client.repository';
import { ClientContactEntity } from '../entity/client-contact.entity';
import { ContactEntity } from '../entity/contact.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { ContactCreateWithClientType, ContactUpdateType } from './contact.interface';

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

	/**
	 * Обновление существующего контакта.
	 * Если phones переданы, телефонный список полностью заменяется.
	 */
	async update(dto: ContactUpdateType): Promise<ContactEntity> {
		const { id, phones, clientId, ...rest } = dto;
		const contact = await this.contactRepo.findOne({ id }, { populate: ['phones', 'clientContact'] });
		if (!contact) {
			throw new NotFoundException(`Contact with id ${id} not found`);
		}

		if (rest.name !== undefined) {
			contact.name = rest.name ?? null;
		}
		if (rest.secondName !== undefined) {
			contact.secondName = rest.secondName ?? null;
		}
		if (rest.lastName !== undefined) {
			contact.lastName = rest.lastName ?? null;
		}
		if (rest.position !== undefined) {
			contact.position = rest.position ?? null;
		}
		if (rest.enabled !== undefined) {
			contact.enabled = rest.enabled;
		}

		if (Array.isArray(phones)) {
			const existingPhones = await this.contactPhoneRepo.find({ contact: { id } });
			if (existingPhones.length) {
				await this.em.removeAndFlush(existingPhones);
			}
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
		}

		// Поддержка изменения связи клиент-контакт (опционально).
		if (clientId != null) {
			const client = await this.clientRepo.findOne({ id: clientId });
			if (!client) {
				throw new NotFoundException(`Client with id ${clientId} not found`);
			}
			const clientContact = await this.em.findOne(
				ClientContactEntity,
				{ contact: { id } },
				{ populate: ['client'] },
			);
			if (clientContact) {
				clientContact.client = client;
				await this.em.persist(clientContact);
			} else {
				await this.em.persist(
					this.em.create(ClientContactEntity, {
						client,
						contact,
					}),
				);
			}
		}

		await this.em.persist(contact);
		await this.em.flush();
		return contact;
	}
}
