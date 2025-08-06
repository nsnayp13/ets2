import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { PartnerEntity } from '../department/partner.entity';
// import {LoadStrategy} from "@mikro-orm/core";

// import {Partner} from './Partner';

@Entity({ schema: 'mngr', tableName: 'department' })
export class DepartmentEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 100, nullable: true })
	title: string | null;

	@ManyToOne({
		entity: () => DepartmentEntity,
		nullable: true,
	})
	parent: DepartmentEntity | null;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'head_user_id' })
	userHead: UserEntity | null;

	// @OneToMany(() => UserEntity, (user) => user.department)
	// users = new Collection<UserEntity>(this);

	@ManyToOne({
		entity: () => PartnerEntity,
		nullable: true,
		fieldName: 'partner_id',
	})
	partner?: PartnerEntity;
}
