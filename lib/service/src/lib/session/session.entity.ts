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

	@Property({ nullable: true, fieldName: 'token_issued_at' })
	tokenIssuedAt?: Date | null;

	@Property({ nullable: false, fieldName: 'expires_at' })
	expiresAt!: Date;

	@ManyToOne(() => AccountEntity, { fieldName: 'account_id', nullable: false })
	account!: AccountEntity;
}
