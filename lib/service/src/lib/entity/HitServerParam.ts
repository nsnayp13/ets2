import { Entity, OneToOne, Property } from '@mikro-orm/core';
import { Hit } from './Hit';

@Entity({ schema: 'hstry' })
export class HitServerParam {
	@OneToOne({ entity: () => Hit, primary: true })
	hit!: Hit;

	@Property({ columnType: 'text', nullable: true })
	params?: string;

	@Property({ columnType: 'text', nullable: true })
	httpAgent?: string;

	@Property({ nullable: true, default: false })
	mousemove?: boolean = false;

	@Property({ nullable: true, default: false })
	jsExecutable?: boolean = false;

	@Property({ length: 150, nullable: true })
	sessionOnBack?: string;
}
