import { Entity, Index, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'reports' })
@Index({ name: 'manager_stat_dc_manager', properties: ['dateCreate', 'manager'] })
export class ManagerStat {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6 })
	dateCreate!: Date;

	@Property()
	orderSum!: number;

	@Property()
	hitSum!: number;

	@ManyToOne({ entity: () => UserEntity })
	manager!: UserEntity;
}
