import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ComplexReplaceEntity } from './complex-replace.entity';

@Entity({ schema: 'prdt', tableName: 'complex_replace_image' })
export class ComplexReplaceImageEntity {
	@PrimaryKey()
	id!: number;

	@ManyToOne({
		entity: () => ComplexReplaceEntity,
		fieldName: 'complex_replace_id',
	})
	complexReplace!: ComplexReplaceEntity;

	@Property({ length: 255 })
	imagePath!: string;
}
