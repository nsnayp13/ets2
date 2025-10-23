import { Entity, Property, PrimaryKey } from '@mikro-orm/core';

@Entity({ schema: 'public', tableName: 'bitrix24_token' })
export class Bitrix24TokenEntity {
	@PrimaryKey()
	id = 1; // Всегда одна запись для системы

	@Property({ fieldName: 'access_token' })
	accessToken!: string;

	@Property({ fieldName: 'refresh_token' })
	refreshToken!: string;

	@Property({ fieldName: 'expires_at' })
	expiresAt!: Date; // Время истечения access token

	@Property()
	domain!: string;

	@Property({ onUpdate: () => new Date(), fieldName: 'updated_at' })
	updatedAt: Date = new Date();

	@Property({ onCreate: () => new Date(), fieldName: 'created_at' })
	createdAt: Date = new Date();
}
