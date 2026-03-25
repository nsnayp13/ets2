import {
	Injectable,
	CanActivate,
	ExecutionContext,
	UnauthorizedException,
} from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { createHash } from 'crypto';
import { TokenEntity, AccountEntity, AccountRepository } from '@ets/service';

/**
 * Guard для внешнего REST API.
 * Читает из req.body: { accessToken, signature, params }.
 * Валидирует подпись: md5(JSON.stringify(params) + accessToken + secretKey).
 * Проверяет token.isApi и account.apiEnabled.
 * Устанавливает req['account'] для использования в контроллере.
 */
@Injectable()
export class ExtApiAuthGuard implements CanActivate {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(AccountEntity)
		private readonly accountRepo: AccountRepository,
	) {}

	@CreateRequestContext()
	async canActivate(context: ExecutionContext): Promise<boolean> {
		const req = context.switchToHttp().getRequest<{
			body?: {
				accessToken?: string;
				signature?: string;
				params?: Record<string, unknown> | null;
				api_version?: string;
			};
			[key: string]: unknown;
		}>();

		const body = req.body ?? {};
		const { accessToken, signature, params } = body;

		if (!accessToken || !signature) {
			throw new UnauthorizedException('accessToken and signature are required');
		}

		const token = await this.em.findOne(
			TokenEntity,
			{ access: accessToken },
			{ populate: ['customer'] },
		);

		if (!token) {
			throw new UnauthorizedException('Invalid accessToken');
		}

		if (!token.isApi) {
			throw new UnauthorizedException('API access not enabled for this token');
		}

		const account = await this.accountRepo.findByIdWithClient(token.customer.id);
		if (!account) {
			throw new UnauthorizedException('Account not found');
		}

		if (!account.apiEnabled) {
			throw new UnauthorizedException('API access not enabled for this account');
		}

		const paramsValue = params === undefined ? null : params;
		const toHash = `${JSON.stringify(paramsValue)}${accessToken}${token.secret}`;
		const expected = createHash('md5').update(toHash, 'binary').digest('hex');

		if (expected !== signature) {
			throw new UnauthorizedException('Invalid signature');
		}

		req['account'] = account;
		return true;
	}
}
