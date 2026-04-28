import { Entity, PrimaryKey, Property } from '@mikro-orm/core';
import { StoPostRepository } from './sto-post.repository';

@Entity({ schema: 'public', tableName: 'sto_post', repository: () => StoPostRepository })
export class StoPostEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 50, nullable: false, unique: true })
	code!: string;

	@Property({ length: 100, nullable: false })
	name!: string;

	@Property({ length: 100, nullable: false, fieldName: 'responsible_name' })
	responsibleName!: string;

	@Property({ columnType: 'int4', nullable: false, default: 0, fieldName: 'sort_order' })
	sortOrder = 0;

	@Property({ columnType: 'boolean', nullable: false, default: true, fieldName: 'is_active' })
	isActive = true;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_create',
	})
	dateCreate!: Date;

	@Property({
		type: 'timestamptz',
		nullable: false,
		columnType: 'timestamptz(6)',
		defaultRaw: 'now()',
		fieldName: 'date_modified',
		onUpdate: () => new Date(),
	})
	dateModified!: Date;
}
