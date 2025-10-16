import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../../user/user.entity';
import { ClientEntity } from '../../entity/client.entity';
import { ClientResponsibleMonthHistoryRepository } from './client-responsible-month-history.repository';

/**
 * @descriton
 * Сохранение промежуточных связей ответственных с подразделениями компаний 1 числа месяца.
 * Используется для панели KPI для определения прироста клиентской базы менеджера.
 * */
@Entity({ repository: () => ClientResponsibleMonthHistoryRepository })
export class ClientResponsibleMonthHistoryEntity {
	@PrimaryKey()
	id!: number;

	@Property({ nullable: false, columnType: 'date' })
	period: Date;

	@ManyToOne({ entity: () => UserEntity, nullable: false })
	user: UserEntity;

	@ManyToOne({ entity: () => ClientEntity, nullable: false })
	client: ClientEntity;

	@Property({ nullable: true, columnType: 'int' })
	potential: number | null;
}
