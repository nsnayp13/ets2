import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { ClientEntity } from '../entity/client.entity';

/**
 * @descriton
 * Сохранение промежуточных связей ответственных с подразделениями компаний 1 числа месяца.
 * Используется для панели KPI для определения прироста клиентской базы менеджера.
 * */
@Entity()
export class ClientResponsibleMonthHistoryEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 6, nullable: false, type: 'date' })
	period: Date;

	@ManyToOne({ entity: () => UserEntity, nullable: false })
	user: UserEntity;

	@ManyToOne({ entity: () => ClientEntity, nullable: false })
	client: ClientEntity;
}
