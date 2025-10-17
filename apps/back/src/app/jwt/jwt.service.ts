import { Injectable } from '@nestjs/common';
import { JwtService as JwtServiceNest } from '@nestjs/jwt';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, SessionService } from '@ets/service';
import { JwtConfig } from './jwt.config';
import { JwtPayloadType } from './jwt.type';

@Injectable()
export class JwtService {
	constructor(
		private readonly em: EntityManager,
		private readonly sessionService: SessionService,
		private jwtServiceNest: JwtServiceNest,
		private jwtConfig: JwtConfig,
	) {}

	async pairCreate(
		account: AccountEntity,
		deviceName: string | null = null,
		ip: string | null = null,
	) {
		const now = new Date();
		const refreshTtlMs = this.parseTtlToMs(this.jwtConfig.refreshTtlMin);
		const refreshExpiresAt = new Date(now.getTime() + refreshTtlMs);

		// Создаем сессию
		const session = await this.sessionService.create(
			account.id,
			deviceName,
			ip,
			now,
			refreshExpiresAt,
		);

		const payload: JwtPayloadType = {
			id: account.id,
			email: account.email,
			sessionId: session.id,
			issuedAt: now.toISOString(),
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

	jwtAccessCreate(payload: JwtPayloadType) {
		return this.jwtServiceNest.sign(payload, {
			expiresIn: this.jwtConfig.accessTtlMin,
			secret: this.jwtConfig.secret,
		});
	}

	async refreshPair(
		oldPayload: JwtPayloadType,
	): Promise<{ refreshToken: string; accessToken: string }> {
		// Проверяем валидность сессии
		const isValid = await this.sessionService.sessionIsValid(
			oldPayload.sessionId,
			oldPayload.issuedAt,
		);

		if (!isValid) {
			throw new Error('Session is invalid');
		}

		const now = new Date();
		const refreshTtlMs = this.parseTtlToMs(this.jwtConfig.refreshTtlMin);
		const refreshExpiresAt = new Date(now.getTime() + refreshTtlMs);

		// Обновляем сессию
		await this.sessionService.updateSession(oldPayload.sessionId, now, refreshExpiresAt);

		const newPayload: JwtPayloadType = {
			id: oldPayload.id,
			email: oldPayload.email,
			sessionId: oldPayload.sessionId,
			issuedAt: now.toISOString(),
		};

		const refreshToken = this.jwtServiceNest.sign(newPayload, {
			expiresIn: this.jwtConfig.refreshTtlMin,
			secret: this.jwtConfig.secret,
		});

		const accessToken = this.jwtServiceNest.sign(newPayload, {
			expiresIn: this.jwtConfig.accessTtlMin,
			secret: this.jwtConfig.secret,
		});

		return { refreshToken, accessToken };
	}

	private parseTtlToMs(ttl: string): number {
		// Парсим TTL (например "7d" или "60m" или "3600s")
		if (ttl.endsWith('d')) {
			return parseInt(ttl) * 24 * 60 * 60 * 1000;
		} else if (ttl.endsWith('h')) {
			return parseInt(ttl) * 60 * 60 * 1000;
		} else if (ttl.endsWith('m')) {
			return parseInt(ttl) * 60 * 1000;
		} else if (ttl.endsWith('s')) {
			return parseInt(ttl) * 1000;
		}
		// Если без суффикса - считаем что это секунды
		return parseInt(ttl) * 1000;
	}
}
