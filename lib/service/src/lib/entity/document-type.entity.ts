import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'document_type' })
export class DocumentTypeEntity {
	@PrimaryKey()
	id!: number;

	@Property({ length: 255 })
	name!: string;

	@Property({ length: 255, nullable: true, fieldName: 'metadata_name' })
	metadataName?: string | null;

	@Property({ columnType: 'text', nullable: true })
	description?: string | null;

	@Property({ nullable: true, fieldName: 'code_1c' })
	code1c?: number | null;

	@Property({ length: 255, fieldName: 'group_name' })
	groupName!: string;
}
