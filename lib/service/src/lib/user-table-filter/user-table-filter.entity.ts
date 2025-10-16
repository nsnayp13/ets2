import { Entity, PrimaryKey, Property, ManyToOne, Index } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';

@Entity({ tableName: 'mngr.user_table_filter' })
@Index({ properties: ['user'] })
export class UserTableFilterEntity {
	@PrimaryKey()
	id!: number;

	@Property()
	dateCreate: Date = new Date();

	@Property()
	tableName!: string;

	@Property()
	name!: string;

	@Property({ nullable: true })
	dateSuggestType?: string;

	@Property({ type: 'text', columnType: 'text' })
	filter!: string; // JSON строка с состоянием DevExtreme

	@Property()
	shared = false;

	@ManyToOne(() => UserEntity)
	user!: UserEntity;
}
