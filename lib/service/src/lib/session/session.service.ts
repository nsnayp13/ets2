import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { SessionEntity } from './session.entity';
import { AccountEntity } from '../account/account.entity';
import { SessionFields } from './session.types';

@Injectable()
export class SessionService {
	constructor(private readonly em: EntityManager) {}

	async create(
		accountId: number,
		deviceName: string | null,
		ip: string | null,
		issuedAt: Date,
		expiresAt: Date,
	): Promise<SessionEntity> {
		const session = new SessionEntity();
		session.account = this.em.getReference(AccountEntity, accountId);
		session.deviceName = deviceName;
		session.ip = ip;
		session.tokenIssuedAt = issuedAt;
		session.expiresAt = expiresAt;

		await this.em.persistAndFlush(session);
		return session;
	}

	async sessionIsValid(sessionId: number, issuedAt: string): Promise<boolean> {
		const session = await this.em.getRepository(SessionEntity).findOne({ id: sessionId });
		if (!session) return false;
		if (session.id !== sessionId) return false;
		// Если tokenIssuedAt = null, значит сессия инвалидирована
		if (!session.tokenIssuedAt) return false;
		// Check version as issued at
		if (issuedAt !== session.tokenIssuedAt.toISOString()) return false;
		return true;
	}

	async updateSession(sessionId: number, issuedAt: Date, expiresAt: Date): Promise<void> {
		const session = await this.em.getRepository(SessionEntity).findOne({ id: sessionId });
		if (!session) {
			throw new Error('Session not found');
		}
		session.tokenIssuedAt = issuedAt;
		session.expiresAt = expiresAt;
		await this.em.persistAndFlush(session);
	}

	async invalidateSession(sessionId: number): Promise<void> {
		const session = await this.em.getRepository(SessionEntity).findOne({ id: sessionId });
		if (!session) {
			throw new Error('Session not found');
		}
		// Инвалидируем сессию, очищая tokenIssuedAt
		session.tokenIssuedAt = null;
		await this.em.persistAndFlush(session);
	}

	async getAccountSessions(accountId: number): Promise<SessionFields[]> {
		const sessions = await this.em
			.getRepository(SessionEntity)
			.find({ account: accountId }, { orderBy: { tokenIssuedAt: 'DESC' } });

		return sessions.map(s => this.entityToFields(s));
	}

	async invalidateMultipleSessions(sessionIds: number[]): Promise<void> {
		const sessions = await this.em
			.getRepository(SessionEntity)
			.find({ id: { $in: sessionIds } });

		sessions.forEach(session => {
			session.tokenIssuedAt = null;
		});

		await this.em.flush();
	}

	private entityToFields(entity: SessionEntity): SessionFields {
		return {
			id: entity.id,
			accountId: entity.account.id,
			deviceName: entity.deviceName ?? null,
			ip: entity.ip ?? null,
			expiresAt: entity.expiresAt,
			tokenIssuedAt: entity.tokenIssuedAt ?? null,
		};
	}
}
