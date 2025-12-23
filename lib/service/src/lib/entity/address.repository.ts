import { EntityRepository } from '@mikro-orm/postgresql';
import { AddressEntity } from './address.entity';
import { AddressUpdateType, AddressFieldsType } from './address.types';

export class AddressRepository extends EntityRepository<AddressEntity> {
	/**
	 * Создание адреса
	 *
	 * @description Создает новый адрес с переданными данными.
	 * Принимает AddressFieldsType (без clientId), так как clientId используется только для создания связи.
	 *
	 * @param data - Данные для создания (AddressFieldsType, без clientId)
	 * @returns Promise<AddressEntity> - Созданный entity
	 */
	async createAddress(data: AddressFieldsType): Promise<AddressEntity> {
		const entity = this.create(data);
		await this.getEntityManager().persistAndFlush(entity);
		return entity;
	}

	/**
	 * Обновление адреса
	 *
	 * @description Обновляет адрес по данным из input. Обновляются только переданные поля.
	 *
	 * @param id - ID адреса для обновления
	 * @param data - Данные для обновления (AddressUpdateType)
	 * @returns Promise<AddressEntity> - Обновленный entity
	 */
	async update(id: string, data: Partial<AddressUpdateType>): Promise<AddressEntity> {
		const entity = await this.findOneOrFail({ id });
		this.assign(entity, data);
		await this.getEntityManager().flush();
		return entity;
	}
}
