import { Entity, OneToOne, OptionalProps, Property } from '@mikro-orm/core';
import { Requisite } from './Requisite';

@Entity({ schema: 'cstmr' })
export class RequisiteCredit {
	[OptionalProps]?: 'dc';

	@OneToOne({ entity: () => Requisite, primary: true, unique: 'uniq_req_id_dolg' })
	requisite!: Requisite;

	@Property({ length: 6, nullable: true })
	datePayment?: Date;

	@Property({ nullable: true })
	delay?: number;

	@Property({ columnType: 'numeric', nullable: true })
	odz?: string;

	@Property({ columnType: 'numeric', nullable: true })
	pdz?: string;

	@Property({ columnType: 'numeric', nullable: true })
	gdz?: string;

	@Property({ nullable: true })
	expired?: number;

	@Property({ length: 6, defaultRaw: 'now()' })
	dc!: Date;
}
