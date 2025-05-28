import { Injectable } from '@nestjs/common';

import { JwtService as JwtServiceNest } from '@nestjs/jwt';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity } from '../account/account.entity';
import { JwtRefreshTokenEntity } from './jwt-refresh-token.entity';
import { jwtConstants } from './constants';

@Injectable()
export class JwtService {
	constructor(
		private readonly em: EntityManager,
		private jwtServiceNest: JwtServiceNest,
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
			{ expiresIn: jwtConstants.refreshTtlMin, secret: jwtConstants.secret },
		);
		await this.em.persistAndFlush(refreshToken);
		return refreshToken.token;
	}

	jwtAccessCreate(payload: { id: number; email: string }) {
		return this.jwtServiceNest.sign(
			{ ...payload },
			{ expiresIn: jwtConstants.accessTtlMin, secret: jwtConstants.secret },
		);
	}

	async find(token: string) {
		return this.em.getRepository(JwtRefreshTokenEntity).findOne({ token });
	}
}
