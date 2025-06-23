import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Company } from './Company';

@Entity({ schema: 'cstmr' })
export class CompanyPdzMail {
	[OptionalProps]?: 'dateSend';

	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@Property({ length: 6, defaultRaw: 'now()' })
	dateSend!: Date;

	@Property({ columnType: 'bpchar', length: 8 })
	contractorCode!: unknown;

	@ManyToOne({ entity: () => Company })
	company!: Company;
}
