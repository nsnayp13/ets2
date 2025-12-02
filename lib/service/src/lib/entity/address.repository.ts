import { EntityRepository } from '@mikro-orm/postgresql';
import { AddressEntity } from './address.entity';
import { AddressUpdateType } from './address.types';

export class AddressRepository extends EntityRepository<AddressEntity> {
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
