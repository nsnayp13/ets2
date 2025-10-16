import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { DepartmentEntity } from '../department/department.entity';
import { SectionRepository } from './section.repository';
// import {LoadStrategy} from "@mikro-orm/core";

// import {Partner} from './Partner';

@Entity({ schema: 'mngr', tableName: 'department', repository: () => SectionRepository })
export class SectionEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 100, nullable: true })
	title: string | null;

	@ManyToOne({
		entity: () => SectionEntity,
		nullable: true,
	})
	parent: SectionEntity | null;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'head_user_id' })
	userHead: UserEntity | null;

	// @OneToMany(() => UserEntity, (user) => user.department)
	// users = new Collection<UserEntity>(this);

	@ManyToOne({
		entity: () => DepartmentEntity,
		nullable: true,
		fieldName: 'partner_id',
	})
	department?: DepartmentEntity;
}
