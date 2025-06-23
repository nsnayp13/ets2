import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { AppEvent } from './AppEvent';
import { AppNotificationStatus } from './AppNotificationStatus';
import { ContentType } from './ContentType';
import { Handler } from './Handler';
import { ReceiverType } from './ReceiverType';

@Entity({ schema: 'common' })
export class AppNotification {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6 })
	dateChange!: Date;

	@Property({ columnType: 'text' })
	content!: string;

	@ManyToOne({ entity: () => ContentType })
	contentType!: ContentType;

	@ManyToOne({ entity: () => AppNotificationStatus })
	notificationStatus!: AppNotificationStatus;

	@ManyToOne({ entity: () => ReceiverType })
	receiverType!: ReceiverType;

	@ManyToOne({ entity: () => AppEvent })
	event!: AppEvent;

	@Property({ columnType: 'int8' })
	receiverId!: string;

	@ManyToOne({ entity: () => Handler, index: 'fki_fkey_handler_id' })
	handler!: Handler;

	@Property({ length: 255, nullable: true })
	action?: string;
}
