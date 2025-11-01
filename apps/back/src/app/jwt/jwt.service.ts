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

	async pairCreate(accountId: number, email: string, sessionId: number, issuedAt: Date) {
		const payload: JwtPayloadType = {
			id: accountId,
			email: email,
			sessionId: sessionId,
			issuedAt: issuedAt.toISOString(),
		};

		const refreshToken = this.jwtServiceNest.sign(payload as Record<string, unknown>, {
			expiresIn: this.jwtConfig.refreshTtlMin,
			secret: this.jwtConfig.secret,
		});

		const accessToken = this.jwtServiceNest.sign(payload as Record<string, unknown>, {
			expiresIn: this.jwtConfig.accessTtlMin,
			secret: this.jwtConfig.secret,
		});

		return { refreshToken, accessToken };
	}
}
