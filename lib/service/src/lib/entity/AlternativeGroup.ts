import { Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'prdt' })
export class AlternativeGroup {
	[OptionalProps]?: 'dateChange' | 'isActive' | 'isVisibleForClient';

	@PrimaryKey({ columnType: 'int8' })
	alternativeGroupId!: string;

	@Property({ length: 50, nullable: true })
	name?: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ defaultRaw: 'now()' })
	dateChange!: Date;

	@ManyToOne({ entity: () => UserEntity, nullable: true })
	user?: UserEntity;

	@Index({ name: 'alternative_group_idx' })
	@Property({ default: false })
	isActive: boolean = false;

	@Property({ default: true })
	isVisibleForClient: boolean = true;
}
