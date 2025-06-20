import { Entity, ManyToOne, OneToOne, OptionalProps, Property } from '@mikro-orm/core';
import { Customer } from './Customer';
import { Hit } from './Hit';

@Entity({ schema: 'hstry' })
export class HitCapcha {
	[OptionalProps]?: 'dc';

	@OneToOne({ entity: () => Hit, primary: true })
	hit!: Hit;

	@Property({ length: 6, defaultRaw: 'now()' })
	dc!: Date;

	@Property({ nullable: true, default: false })
	entered?: boolean = false;

	@ManyToOne({ entity: () => Customer })
	customer!: Customer;
}
