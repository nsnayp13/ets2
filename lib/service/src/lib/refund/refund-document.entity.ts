import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';

@Entity({ schema: 'public', tableName: 'document' })
export class RefundDocumentEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'user_id' })
	user?: UserEntity;

	@Property({ length: 255 })
	fileName!: string;

	@Property({ length: 500, nullable: true })
	filePath?: string;

	@Property({ columnType: 'text', nullable: true })
	description?: string;

	@Property({ columnType: 'timestamp', defaultRaw: 'now()', fieldName: 'date_create' })
	dateCreate!: Date;
}
