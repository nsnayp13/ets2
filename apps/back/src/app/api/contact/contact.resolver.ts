import { Query, Resolver, Args, Int, ResolveField, Parent, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ContactRepository, ContactPhoneRepository, ContactService } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { ContactOutput } from './model/contact.output';
import { ContactOutputMapper } from './mappers/contact-output.mapper';
import { ContactFilterInput } from './model/contact-filter.input';
import { ContactCreateInput } from './model/contact-create.input';
import { ContactUpdateInput } from './model/contact-update.input';
import { ClientOutput } from '../client/model/client.output';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';

/**
 * Contact Resolver - GraphQL resolver для контактов
 *
 * @description Resolver для работы с контактами через GraphQL API.
 * Предоставляет query для получения контакта по ID.
 */
@Resolver(() => ContactOutput)
@UseGuards(AuthGuard)
export class ContactResolver {
	constructor(
		private readonly contactRepository: ContactRepository,
		private readonly contactPhoneRepository: ContactPhoneRepository,
		private readonly contactService: ContactService,
		private readonly em: EntityManager,
		private readonly contactOutputMapper: ContactOutputMapper,
		private readonly clientDataLoader: ClientDataLoader,
		private readonly clientOutputMapper: ClientOutputMapper,
	) {}

	/**
	 * Получение контакта по ID
	 *
	 * @description Query для получения одного контакта по идентификатору. Output модель содержит простые данные.
	 * Связи разрешаются через ResolveField методы.
	 *
	 * @param id - Идентификатор контакта (типизированный как number)
	 * @returns Promise<ContactOutput | null> - Output модель контакта или null если не найден
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   contact(id: 1) {
	 *     id
	 *     name
	 *     secondName
	 *     lastName
	 *     enabled
	 *     phones {
	 *       id
	 *       phoneNumber
	 *       ext
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@Query(() => [ContactOutput])
	async contacts(
		@Args('ids', { type: () => [Int], nullable: true }) ids?: number[],
		@Args('filter', { type: () => ContactFilterInput, nullable: true })
		filter?: ContactFilterInput,
	): Promise<ContactOutput[]> {
		// Если передан filter с phone, ищем через ContactPhoneEntity
		if (filter?.phone) {
			const phoneEntities = await this.contactPhoneRepository.find(
				{ phoneNumber: filter.phone },
				{ populate: ['contact', 'contact.phones'] },
			);

			// Получаем уникальные контакты
			const contactIds = new Set<number>();
			phoneEntities.forEach(phone => {
				if (phone.contact?.id) {
					contactIds.add(phone.contact.id);
				}
			});

			if (contactIds.size > 0) {
				const entities = await this.contactRepository.find(
					{ id: { $in: Array.from(contactIds) } },
					{ populate: ['phones'] },
				);
				return entities.map(entity => this.contactOutputMapper.entityToOutput(entity));
			}
			return [];
		}

		// Обычный поиск по IDs
		const where = ids && ids.length > 0 ? { id: { $in: ids } } : {};
		const entities = await this.contactRepository.find(where);
		// Популируем телефоны для всех контактов
		if (entities.length > 0) {
			await this.em.populate(entities, ['phones']);
		}
		return entities.map(entity => this.contactOutputMapper.entityToOutput(entity));
	}

	@Query(() => ContactOutput, { nullable: true })
	async contact(@Args('id', { type: () => Int }) id: number): Promise<ContactOutput | null> {
		const entities = await this.contacts([id]);
		return entities[0] || null;
	}

	@ResolveField(() => ClientOutput, { nullable: true })
	async client(@Parent() contact: ContactOutput): Promise<ClientOutput | null> {
		// Получаем client через ContactDataLoader или напрямую через репозиторий
		const contactEntity = await this.contactRepository.findOne(
			{ id: contact.id },
			{ populate: ['clientContact', 'clientContact.client'] },
		);

		if (contactEntity?.clientContact?.client) {
			return this.clientOutputMapper.entityToOutput(contactEntity.clientContact.client);
		}

		return null;
	}

	@Mutation(() => ContactOutput)
	async createContact(@Args('input') input: ContactCreateInput): Promise<ContactOutput> {
		const entity = await this.contactService.create(input);
		await this.em.populate(entity, ['phones']);
		return this.contactOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => ContactOutput)
	async updateContact(@Args('input') input: ContactUpdateInput): Promise<ContactOutput> {
		const entity = await this.contactService.update(input);
		await this.em.populate(entity, ['phones']);
		return this.contactOutputMapper.entityToOutput(entity);
	}
}
