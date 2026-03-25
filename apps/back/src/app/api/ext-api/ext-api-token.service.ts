import { ForbiddenException, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { randomBytes } from 'crypto';
import { AccountEntity, TokenEntity } from '@ets/service';
import { extractRealIp } from '../../utils/ip.utils';
import { ExtApiTokenOutput } from './model/ext-api-token.output';
import { ExtApiTokenOutputMapper } from './mappers/ext-api-token-output.mapper';

@Injectable()
export class ExtApiTokenService {
	constructor(
		private readonly em: EntityManager,
		private readonly extApiTokenOutputMapper: ExtApiTokenOutputMapper,
	) {}

	/**
	 * Удаляет прежние API-токены аккаунта (isApi) и создаёт новую пару access/secret.
	 */
	async regenerateForAccount(
		accountId: number,
		headers: Record<string, string>,
	): Promise<ExtApiTokenOutput> {
		const acc = await this.em.findOne(AccountEntity, accountId);
		if (!acc?.apiEnabled) {
			throw new ForbiddenException('API не включён для этого аккаунта');
		}

		const ip = extractRealIp(headers) ?? '0.0.0.0';

		const oldTokens = await this.em.find(TokenEntity, { customer: accountId, isApi: true });
		if (oldTokens.length > 0) {
			await this.em.removeAndFlush(oldTokens);
		}

		const token = new TokenEntity();
		token.access = randomBytes(16).toString('hex');
		token.secret = randomBytes(16).toString('hex');
		token.customer = this.em.getReference(AccountEntity, accountId);
		token.ip = ip;
		token.isApi = true;

		this.em.persist(token);
		await this.em.flush();

		return this.extApiTokenOutputMapper.entityToOutput(token);
	}
}
