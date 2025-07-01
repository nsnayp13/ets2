import { Collection, Entity, Index, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { AlternativeEntity } from './alternative.entity';

@Entity({ schema: 'prdt', tableName: 'alternative_group' })
export class AlternativeGroupEntity {
	@PrimaryKey({ columnType: 'int8' })
	alternativeGroupId!: string;

	@Property({ length: 50, nullable: true })
	name?: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ defaultRaw: 'now()' })
	dateChange!: Date;

	// @ManyToOne({entity: () => UserEntity, nullable: true})
	// user?: UserEntity;

	@Index({ name: 'alternative_group_idx' })
	@Property({ default: false })
	isActive = false;

	@Property({ default: true })
	isVisibleForClient = true;

	@OneToMany(() => AlternativeEntity, alter => alter.alternativeGroup)
	alternatives = new Collection<AlternativeEntity>(this);
}
