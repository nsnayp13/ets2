import { Query, Resolver, Args, Mutation } from '@nestjs/graphql';
import { UseGuards, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { AddressOutput } from './model/address.output';
import { AddressRepository, ClientEntity, ClientAddressEntity } from '@ets/service';
import { AddressOutputMapper } from './mappers/address-output.mapper';
import { AddressUpdateInput } from './model/address-update.input';
import { AddressCreateInput } from './model/address-create.input';
import { EntityManager } from '@mikro-orm/postgresql';

/**
 * Address Resolver - Резолвер для работы с адресами
 *
 * @description GraphQL резолвер для адресов. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - Все поля адреса возвращаются через mapper из entity
 * - Mapper преобразует AddressEntity в AddressOutput со всеми полями (кроме связей)
 */
@Resolver(() => AddressOutput)
@UseGuards(AuthGuard)
export class AddressResolver {
	constructor(
		private readonly addressRepository: AddressRepository,
		private readonly addressOutputMapper: AddressOutputMapper,
		private readonly em: EntityManager,
	) {}

	/**
	 * Получение списка адресов по массиву ID
	 *
	 * @description Query для получения адресов по списку идентификаторов.
	 * Каждый entity мапится в output со всеми полями (кроме связей).
	 * Можно передать один ID для получения одного адреса или несколько для получения нескольких.
	 *
	 * @param ids - Массив идентификаторов адресов
	 * @returns Promise<AddressOutput[]> - Массив output моделей адресов
	 */
	@Query(() => [AddressOutput])
	async addresses(
		@Args('ids', { type: () => [String] }) ids: string[],
	): Promise<AddressOutput[]> {
		const entities = await this.addressRepository.find({ id: { $in: ids } });
		return entities.map(entity => this.addressOutputMapper.entityToOutput(entity));
	}

	/**
	 * Мутация для создания адреса
	 *
	 * @description Создает новый адрес и связывает его с клиентом через ClientAddressEntity.
	 * Принимает Input с валидированными данными, включая обязательный clientId.
	 * AddressRepository создает entity, затем создается связь с клиентом, затем mapper преобразует в output.
	 *
	 * @param input - Input модель с данными для создания (имплементирует AddressCreateType)
	 * @returns Promise<AddressOutput> - Созданный output со всеми полями (кроме связей)
	 */
	@Mutation(() => AddressOutput)
	async createAddress(@Args('input') input: AddressCreateInput): Promise<AddressOutput> {
		// Исключаем clientId из данных для создания адреса, так как это поле не относится к AddressEntity
		const { clientId, ...addressData } = input;

		// Проверяем существование клиента
		const client = await this.em.findOne(ClientEntity, { id: clientId });
		if (!client) {
			throw new NotFoundException(`Client with id ${clientId} not found`);
		}

		// Создаем адрес
		const addressEntity = await this.addressRepository.createAddress(addressData);

		// Создаем связь между клиентом и адресом
		const clientAddress = this.em.create(ClientAddressEntity, {
			client,
			address: addressEntity,
		});
		await this.em.persistAndFlush(clientAddress);

		return this.addressOutputMapper.entityToOutput(addressEntity);
	}

	/**
	 * Мутация для обновления адреса
	 *
	 * @description Обновляет адрес по ID. Принимает Input с валидированными данными.
	 * AddressRepository обновляет entity, затем mapper преобразует его в output со всеми полями.
	 *
	 * @param input - Input модель с данными для обновления (имплементирует AddressUpdateType)
	 * @returns Promise<AddressOutput> - Обновленный output со всеми полями (кроме связей)
	 */
	@Mutation(() => AddressOutput)
	async updateAddress(@Args('input') input: AddressUpdateInput): Promise<AddressOutput> {
		const entity = await this.addressRepository.update(input.id, input);
		return this.addressOutputMapper.entityToOutput(entity);
	}
}
