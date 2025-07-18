import { Entity, Index, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { AccountEntity } from '../account/account.entity';

@Entity({ schema: 'cstmr', tableName: 'token' })
export class TokenEntity {
	@PrimaryKey()
	id!: number;

	@Index({ name: 'token_idx' })
	@Property()
	access!: string;

	@Property()
	secret!: string;

	@ManyToOne({ entity: () => AccountEntity, index: 'token_idx1' })
	customer!: AccountEntity;

	@Property()
	ip!: string;

	@Property({ nullable: true, default: false })
	isApi?: boolean = false;
}
