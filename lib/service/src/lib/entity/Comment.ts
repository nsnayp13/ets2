import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Company } from './Company';
import { Customer } from './Customer';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'cstmr' })
export class Comment {
	[OptionalProps]?: 'date';

	@PrimaryKey()
	id!: number;

	@Property({ columnType: 'text', nullable: true })
	comment?: string;

	@ManyToOne({ entity: () => UserEntity, nullable: true })
	user?: UserEntity;

	@ManyToOne({ entity: () => Customer, nullable: true })
	customer?: Customer;

	@Property({ length: 6, defaultRaw: 'now()' })
	date!: Date;

	@ManyToOne({ entity: () => Company, nullable: true })
	company?: Company;
}
