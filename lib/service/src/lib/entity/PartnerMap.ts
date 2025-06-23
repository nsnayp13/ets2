import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { Partner } from './Partner';

@Entity({ schema: 'partner' })
@Unique({ name: 'partner_map_idx', properties: ['partnerIdFrom', 'partnerIdTo'] })
export class PartnerMap {
	[OptionalProps]?: 'active' | 'airActive' | 'coef';

	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => Partner, fieldName: 'partner_id_from' })
	partnerIdFrom!: Partner;

	@ManyToOne({ entity: () => Partner, fieldName: 'partner_id_to' })
	partnerIdTo!: Partner;

	@Property()
	srok!: number;

	@Property({ columnType: 'float8', defaultRaw: '1' })
	coef!: string;

	@Property({ nullable: true })
	airTimeframe?: number;

	@Property({ columnType: 'int2', nullable: true })
	airPrice?: number;

	@Property({ default: true })
	active: boolean = true;

	@Property({ default: false })
	airActive: boolean = false;
}
