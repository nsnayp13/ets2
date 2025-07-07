import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class CallStatusEntity {
	@Property({ length: 100, nullable: true })
	status!: string;

	@PrimaryKey()
	id!: number;
}
