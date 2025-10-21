import { Injectable } from '@nestjs/common';
import { JwtService as JwtServiceNest } from '@nestjs/jwt';
import { JwtConfig } from './jwt.config';
import { JwtPayloadType } from './jwt.type';

@Injectable()
export class JwtService {
	constructor(
		private jwtServiceNest: JwtServiceNest,
		private jwtConfig: JwtConfig,
	) {}

	async pairCreate(accountId: number, sessionId: number, issuedAt: Date) {
		const payload: JwtPayloadType = {
			id: accountId,

			sessionId: sessionId,
			issuedAt: issuedAt.toISOString(),
		};

		const refreshToken = this.jwtServiceNest.sign(payload, {
			expiresIn: this.jwtConfig.refreshTtlMin,
			secret: this.jwtConfig.secret,
		});

		const accessToken = this.jwtServiceNest.sign(payload, {
			expiresIn: this.jwtConfig.accessTtlMin,
			secret: this.jwtConfig.secret,
		});

		return { refreshToken, accessToken };
	}
}
