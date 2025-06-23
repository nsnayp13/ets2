import { Entity, OneToOne, OptionalProps, Property } from '@mikro-orm/core';
import { Document } from './Document';

@Entity({ tableName: 'realization' })
export class Realization_Public {
	[OptionalProps]?: 'isPaid';

	@OneToOne({ entity: () => Document, primary: true })
	document!: Document;

	@Property({ default: false })
	isPaid: boolean = false;

	@Property({ nullable: true })
	datePayment?: Date;
}
