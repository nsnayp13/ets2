import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'file' })
export class FileEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@Property({ length: 255, nullable: false })
	filename!: string;

	@Property({ columnType: 'text', nullable: false })
	filepath!: string; // Путь в nas папке

	@Property({ length: 100, nullable: false })
	mimeType!: string;

	@Property({ default: false })
	saved!: boolean;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'created_at' })
	createdAt!: Date;

	@Property({ length: 6, nullable: true, onUpdate: () => new Date(), fieldName: 'updated_at' })
	updatedAt?: Date;
}
