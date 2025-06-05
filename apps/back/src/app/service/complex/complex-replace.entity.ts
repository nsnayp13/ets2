import { Collection, Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { ComplexReplaceProductEntity } from './complex-replace-product.entity';
import { ComplexReplaceImageEntity } from './complex-replace-image.entity';

@Entity({ schema: 'prdt', tableName: 'complex_replace' })
export class ComplexReplaceEntity {
	@PrimaryKey({ fieldName: 'complex_replace_id' })
	id!: number;

	@Property({ length: 50, nullable: true })
	name?: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateChange!: Date;

	@ManyToOne({ entity: () => UserEntity, nullable: true })
	user?: UserEntity;

	@Property({ default: false })
	isActive = false;

	@OneToMany(() => ComplexReplaceProductEntity, entity => entity.complexReplace)
	complexProducts = new Collection<ComplexReplaceProductEntity>(this);

	@OneToMany(() => ComplexReplaceImageEntity, entity => entity.complexReplace)
	complexImages = new Collection<ComplexReplaceImageEntity>(this);
}
