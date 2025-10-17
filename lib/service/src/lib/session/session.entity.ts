import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { AccountEntity } from '../account/account.entity';

@Entity({ tableName: 'session' })
export class SessionEntity {
	@PrimaryKey()
	id!: number;

	@Property({ nullable: true })
	deviceName?: string;

	@Property({ nullable: true })
	ip?: string;

	@Property({ nullable: false })
	tokenIssuedAt!: Date;

	@Property({ nullable: false })
	expiresAt!: Date;

	@ManyToOne(() => AccountEntity)
	account!: AccountEntity;
}
