import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({
	schema: 'public',
	tableName: 'email_watcher_state',
})
export class EmailWatcherStateEntity {
	@PrimaryKey({ columnType: 'varchar(255)' })
	key!: string;

	@Property({ columnType: 'text', nullable: true })
	value: string | null = null;

	@Property({ columnType: 'text', nullable: true })
	description: string | null = null;

	@Property({ columnType: 'jsonb', nullable: true })
	metadata: Record<string, any> | null = null;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate: Date;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dm' })
	dateUpdate: Date;
}
