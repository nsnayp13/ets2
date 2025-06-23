import { Entity, OneToOne, OptionalProps, Property } from '@mikro-orm/core';
import { UserEntity } from './UserEntity';

@Entity()
export class ManagerSales {
	[OptionalProps]?:
		| 'canRecieveCall'
		| 'planFromCompany'
		| 'showInMonitor'
		| 'showInMp'
		| 'visibleInContacts';

	@OneToOne({ entity: () => UserEntity, primary: true })
	user!: UserEntity;

	@Property({ nullable: true })
	reanimated?: number;

	@Property({ default: false })
	canRecieveCall: boolean = false;

	@Property({ default: false })
	visibleInContacts: boolean = false;

	@Property({ default: true })
	showInMonitor: boolean = true;

	@Property({ default: true })
	showInMp: boolean = true;

	@Property({ columnType: 'numeric', nullable: true })
	salary?: string;

	@Property({ default: false })
	planFromCompany: boolean = false;
}
