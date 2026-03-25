import { Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, TokenEntity } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx } from '../../decorators/context.decorator';
import { ExtApiTokenOutput } from './model/ext-api-token.output';
import { ExtApiTokenOutputMapper } from './mappers/ext-api-token-output.mapper';
import { ExtApiTokenService } from './ext-api-token.service';

type GqlReqContext = { req?: { headers?: Record<string, string | string[] | undefined> } };

/**
 * GraphQL: последний API-токен аккаунта из контекста авторизации.
 * См. REST ext-api и страницу документации в ЛК.
 */
@Resolver(() => ExtApiTokenOutput)
@UseGuards(AuthGuard)
export class ExtApiTokenResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly extApiTokenOutputMapper: ExtApiTokenOutputMapper,
		private readonly extApiTokenService: ExtApiTokenService,
	) {}

	@Query(() => ExtApiTokenOutput, {
		nullable: true,
		name: 'extApiToken',
		description:
			'Последний токен внешнего API (isApi) для текущего аккаунта. Только если у аккаунта включён apiEnabled; иначе null.',
	})
	async extApiToken(@AccountCtx() account: AccountEntity): Promise<ExtApiTokenOutput | null> {
		const acc = await this.em.findOne(AccountEntity, account.id);
		if (!acc?.apiEnabled) {
			return null;
		}

		const token = await this.em.findOne(
			TokenEntity,
			{ customer: account.id, isApi: true },
			{ orderBy: { id: 'DESC' } },
		);

		if (!token) {
			return null;
		}

		return this.extApiTokenOutputMapper.entityToOutput(token);
	}

	@Mutation(() => ExtApiTokenOutput, {
		name: 'regenerateExtApiToken',
		description:
			'Создать новую пару ключей внешнего API: старые isApi-токены аккаунта удаляются. Только при apiEnabled.',
	})
	async regenerateExtApiToken(
		@AccountCtx() account: AccountEntity,
		@Context() context: GqlReqContext,
	): Promise<ExtApiTokenOutput> {
		const raw = context.req?.headers ?? {};
		const headers: Record<string, string> = {};
		for (const [k, v] of Object.entries(raw)) {
			if (typeof v === 'string') {
				headers[k.toLowerCase()] = v;
			} else if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string') {
				headers[k.toLowerCase()] = v[0];
			}
		}
		return this.extApiTokenService.regenerateForAccount(account.id, headers);
	}
}
