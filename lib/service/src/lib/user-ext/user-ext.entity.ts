import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { CallProviderEntity } from '../call-provider/call-provider.entity';
import { UserExtRepository } from './user-ext.repository';

@Entity({ schema: 'mngr', tableName: 'user_ext', repository: () => UserExtRepository })
export class UserExtEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => UserEntity, nullable: false })
	user: UserEntity;

	@ManyToOne({ entity: () => CallProviderEntity, nullable: false })
	provider: CallProviderEntity;

	@Property({ length: 255, nullable: true })
	ext: string | null;
}
