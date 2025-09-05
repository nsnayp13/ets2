import { Injectable } from '@nestjs/common';

import { JwtService as JwtServiceNest } from '@nestjs/jwt';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, JwtRefreshTokenEntity } from '@ets/service';
import { JwtConfig } from './jwt.config';

@Injectable()
export class JwtService {
	constructor(
		private readonly em: EntityManager,
		private jwtServiceNest: JwtServiceNest,
		private jwtConfig: JwtConfig,
	) {}

	async pairCreate(account: AccountEntity) {
		const payload = { id: account.id, email: account.email };
		const refreshToken = await this.jwtRefreshCreate(account);
		const accessToken = this.jwtAccessCreate(payload);
		return { refreshToken, accessToken };
	}

	async jwtRefreshCreate(account: AccountEntity) {
		const refreshToken = new JwtRefreshTokenEntity();
		refreshToken.account = account;
		refreshToken.token = this.jwtServiceNest.sign(
			{ id: account.id, email: account.email },
			{ expiresIn: this.jwtConfig.refreshTtlMin, secret: this.jwtConfig.secret },
		);
		await this.em.persistAndFlush(refreshToken);
		return refreshToken.token;
	}

	jwtAccessCreate(payload: { id: number; email: string }) {
		return this.jwtServiceNest.sign(
			{ ...payload },
			{ expiresIn: this.jwtConfig.accessTtlMin, secret: this.jwtConfig.secret },
		);
	}

	async find(token: string) {
		return this.em.getRepository(JwtRefreshTokenEntity).findOne({ token });
	}
}
