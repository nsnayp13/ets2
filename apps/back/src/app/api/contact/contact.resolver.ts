import { Query, Resolver, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ContactRepository } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { ContactOutput } from './model/contact.output';
import { ContactOutputMapper } from './mappers/contact-output.mapper';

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
		private readonly em: EntityManager,
		private readonly contactOutputMapper: ContactOutputMapper,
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
	): Promise<ContactOutput[]> {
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
}
