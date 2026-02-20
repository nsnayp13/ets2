import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { UserEntity } from './user.entity';
import { SectionEntity } from '../section/section.entity';

/**
 * Таблица из старого бэка (siteapi): membership.user_access_division_site.
 * Связь пользователь — разрешённые к просмотру подразделения (division).
 * В текущем проекте division = section (mngr.department), поэтому division_id → SectionEntity.
 */
@Entity({ schema: 'membership', tableName: 'user_access_division_site' })
export class UserAccessDivisionEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity, fieldName: 'user_id' })
	user!: UserEntity;

	@ManyToOne({ entity: () => SectionEntity, fieldName: 'division_id' })
	division!: SectionEntity;
}
