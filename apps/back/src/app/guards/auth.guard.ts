import {
	Injectable,
	CanActivate,
	ExecutionContext,
	UnauthorizedException,
	SetMetadata,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { UserEntity } from '@ets/service';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AccountRepository } from 'lib/service/src/lib/account/account.repository';
import { TokenEntity, RightsService } from '@ets/service';
import { Role } from '../enums/role.enum';
import { Reflector } from '@nestjs/core';
import { JwtConfig } from '../jwt/jwt.config';

// Метаданные для ролей
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class AuthGuard implements CanActivate {
	private readonly ka1cToken = '1c=d@enu324d32yhr73rg23r673gufbHHGjwad-34902-!123';
	private readonly n8nToken = 'n8n=d@enu324d3123123d435t5456123';
	private readonly evgenToken = 'AWdc4tj8fF*&h478ehfUSEf74th5gh';
	private readonly nodeToken = 'node=d@eJhwcg63cy6gf7f46f&awDFwd@345fjj';

	constructor(
		private jwtService: JwtService,
		private readonly em: EntityManager,
		private readonly accountRepo: AccountRepository,
		private readonly reflector: Reflector,
		private readonly jwtConfig: JwtConfig,
		private readonly rightsService: RightsService,
	) {}

	@CreateRequestContext()
	async canActivate(context: ExecutionContext): Promise<boolean> {
		type ReqLike = { headers?: Record<string, string>; account?: { id: number }; user?: { id: number }; [k: string]: unknown };
		let req: ReqLike;

		if (context.getType() === 'http') {
			req = context.switchToHttp().getRequest();
		} else {
			// Получаем контекст GraphQL
			const gqlContext = GqlExecutionContext.create(context);
			const ctx = gqlContext.getContext();

			// Для подписок context может быть в разных местах (context передаёт _wsConnection, _wsExtra)
			const conn = (ctx._wsConnection ?? ctx.connection) as Record<string, unknown> | undefined;
			const ext = (ctx._wsExtra ?? ctx.extra) as { req?: ReqLike } | undefined;

			req =
				(ctx.req as ReqLike) ??
				ext?.req ??
				(conn?.context as { req?: ReqLike })?.req ??
				(conn?.extra as { req?: ReqLike })?.req ??
				(ctx as ReqLike);
			// Fallback: строим req из connectionParams если headers отсутствуют
			if (req && (!req.headers?.['authorization'] && !req.headers?.['Authorization'])) {
				const params =
					(conn?.context as { connectionParams?: Record<string, string> })?.connectionParams ??
					(conn?.connectionParams as Record<string, string>);
				if (params?.Authorization || params?.authorization) {
					req = {
						...req,
						headers: {
							...(req.headers ?? {}),
							authorization: params.Authorization ?? params.authorization ?? '',
							'account-id': params['Account-Id'] ?? params['account-id'] ?? '',
						},
					};
				}
			}
		}

		// Логирование для диагностики (только для подписок)
		const handler = context.getHandler();
		const handlerName = handler?.name || 'unknown';
		const isSubscription =
			context.getType() !== 'http' &&
			(handlerName.includes('subscription') ||
				handlerName.includes('Subscription') ||
				handlerName.includes('offerRequestMessageAdded'));

		if (isSubscription) {
			console.log('[AuthGuard] Subscription context:', {
				handlerName,
				reqKeys: req ? Object.keys(req) : [],
				reqHeaders: req?.headers ? Object.keys(req.headers) : [],
				hasAuthorization: !!(req?.headers?.authorization || req?.headers?.Authorization),
				hasAccount: !!req?.account,
			});

			// Для подписок account уже установлен в req из onConnect
			// Если account есть, используем его без повторной проверки токена
			if (req?.account) {
				console.log('[AuthGuard] Subscription: Using account from connection context:', {
					accountId: req.account.id,
				});
				// Проверяем роли
				const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
					context.getHandler(),
					context.getClass(),
				]);
				this.checkRoles(req, requiredRoles);
				return true;
			}
		}

		const token = this.extractTokenFromHeader(req);
		const accountId = this.extractAccountIdFromHeader(req);
		const customerHeader = req?.headers?.['customer'] ?? req?.headers?.['Customer'];

		if (!token) {
			if (isSubscription) {
				console.error('[AuthGuard] No token found in subscription request:', {
					handlerName,
					hasReq: !!req,
					hasHeaders: !!req?.headers,
					headersKeys: req?.headers ? Object.keys(req.headers) : [],
					authorizationValue: req?.headers?.authorization || req?.headers?.Authorization,
					hasAccount: !!req?.account,
				});
			}
			throw new UnauthorizedException();
		}

		// Получаем требуемые роли из метаданных
		const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
			context.getHandler(),
			context.getClass(),
		]);

		// === Проверка токена 1С ===
		if (token === this.ka1cToken) {
			req['1c'] = true;
			req['role'] = Role.ALFAAUTO;
			req['componentRightsKeys'] = [];
			this.checkRoles(req, requiredRoles);
			console.log('[AuthGuard] Final state:', {
				accountId: req['account']?.id || null,
				userId: req['user']?.id || null,
				role: req['role'] || null,
			});
			return true;
		}

		if (token === this.evgenToken) {
			req['evgen'] = true;
			req['role'] = Role.EVGEN;
			req['componentRightsKeys'] = [];
			this.checkRoles(req, requiredRoles);
			console.log('[AuthGuard] Final state:', {
				accountId: req['account']?.id || null,
				userId: req['user']?.id || null,
				role: req['role'] || null,
			});
			return true;
		}

		// === Проверка токенов n8n/node ===
		if (token === this.n8nToken || token === this.nodeToken) {
			if (token === this.nodeToken) {
				req['node'] = true;
				req['role'] = Role.NODE; // Устанавливаем роль для nodeToken
			} else if (token === this.n8nToken) {
				req['role'] = Role.N8N;
				req['n8n'] = true;
			}

			const accountOrigin = await this.accountRepo.findByIdWithClient(4225);

			if (!accountOrigin) {
				throw new UnauthorizedException('Account not found');
			}
			req['account'] = accountOrigin;

			// Ищем пользователя по accountId (ссылка на account)
			const user = await this.em.findOne(UserEntity, { account: accountOrigin.id });
			if (user) {
				req['user'] = user;
			}
			req['componentRightsKeys'] = user
				? await this.rightsService.getComponentKeysByUser(user)
				: [];
			// Для n8nToken роль N8N уже установлена выше, для nodeToken - NODE. Без user — CLIENT.

			if (accountId && user) {
				if (!user.active) {
					throw new UnauthorizedException('User is not active');
				}
				const account = await this.accountRepo.findByIdWithClient(Number(accountId));

				if (!account) {
					throw new UnauthorizedException('Account not found');
				}
				req['accountOrigin'] = accountOrigin;
				req['account'] = account;
			}

			this.checkRoles(req, requiredRoles);
			console.log('[AuthGuard] Final state:', {
				accountId: req['account']?.id || null,
				userId: req['user']?.id || null,
				role: req['role'] || null,
			});
			return true;
		}

		// TODO: удалить после перехода на новый токен
		// === Проверка старого токена (TokenEntity) ===
		const oldToken = await this.em.findOne(
			TokenEntity,
			{ access: token },
			{ populate: ['customer'] },
		);
		if (oldToken) {
			let account = await this.accountRepo.findByIdWithClient(oldToken.customer.id);
			const requestedAccountId = accountId ?? customerHeader;
			if (requestedAccountId) {
				const customerAccount = await this.accountRepo.findByIdWithClient(
					Number(requestedAccountId),
				);
				if (!customerAccount) {
					throw new UnauthorizedException(`Account ${requestedAccountId} not found`);
				}
				req['accountOrigin'] = account;
				account = customerAccount;
			}
			if (!account) {
				throw new UnauthorizedException('Account not found');
			}
			req['account'] = account;
			const user = await this.em.findOne(UserEntity, { account: account.id });
			if (user) {
				req['user'] = user;
				req['role'] = Role.MANAGER;
				if (user.active === false) {
					throw new UnauthorizedException('User is not active');
				}
			} else {
				req['role'] = Role.CLIENT;
			}
			req['componentRightsKeys'] = user
				? await this.rightsService.getComponentKeysByUser(user)
				: [];
			this.checkRoles(req, requiredRoles);
			console.log('[AuthGuard] Final state:', {
				accountId: req['account']?.id || null,
				userId: req['user']?.id || null,
				role: req['role'] || null,
			});
			return true;
		}

		// === Проверка JWT токена (новый способ) ===
		const payload = await this.jwtService.verifyAsync(token, {
			secret: this.jwtConfig.secret,
		});

		const accountOrigin = await this.accountRepo.findByIdWithClient(payload.id);

		if (!accountOrigin) {
			throw new UnauthorizedException('Account not found');
		}

		req['account'] = accountOrigin;

		// Ищем пользователя по customerId (ссылка на account)
		const user = await this.em.findOne(UserEntity, { account: accountOrigin.id });
		if (user) {
			req['user'] = user;
			req['role'] = Role.MANAGER;
		} else {
			// Акт без User — роль CLIENT, componentRights будет пустым в profile
			req['role'] = Role.CLIENT;
		}
		req['componentRightsKeys'] = user
			? await this.rightsService.getComponentKeysByUser(user)
			: [];

		if (accountId && user) {
			if (!user.active) {
				throw new UnauthorizedException('User is not active');
			}
			const account = await this.accountRepo.findByIdWithClient(Number(accountId));

			if (!account) {
				throw new UnauthorizedException('Account not found');
			}
			req['accountOrigin'] = accountOrigin;
			req['account'] = account;
		}

		this.checkRoles(req, requiredRoles);

		// Логирование для отладки
		const finalAccountId = req['account']?.id || null;
		const finalUserId = req['user']?.id || null;
		const finalRole = req['role'] || null;
		console.log('[AuthGuard] Final state:', {
			accountId: finalAccountId,
			userId: finalUserId,
			role: finalRole,
		});

		return true;
	}

	/**
	 * Проверяет роли пользователя
	 * Если роли не указаны в декораторе @Roles(), по умолчанию требуется Role.ADMIN
	 * @param req - объект запроса с установленной ролью пользователя
	 * @param requiredRoles - массив требуемых ролей из декоратора @Roles()
	 */
	private checkRoles(req: any, requiredRoles: Role[] | undefined): void {
		// Если роли не указаны в декораторе, по умолчанию требуется ADMIN
		const rolesToCheck =
			requiredRoles && requiredRoles.length > 0 ? requiredRoles : [Role.ADMIN];

		const userRole = req['role'];
		console.log(rolesToCheck, userRole);

		// if (!userRole || !rolesToCheck.includes(userRole)) {
		// 	throw new UnauthorizedException(
		// 		`Access denied. Required roles: ${rolesToCheck.join(', ')}. Your role: ${userRole || 'none'}`,
		// 	);
		// }
	}

	private extractAccountIdFromHeader(request: {
		headers?: Record<string, string>;
	}): string | undefined {
		// Безопасная проверка на наличие headers
		if (!request || !request.headers) {
			return undefined;
		}

		const authHeader =
			request.headers['account-id'] ??
			request.headers['Account-id'] ??
			request.headers['Account-Id'];

		if (!authHeader) {
			return undefined;
		}
		return authHeader;
	}

	private extractTokenFromHeader(request: {
		headers?: Record<string, string>;
	}): string | undefined {
		// Безопасная проверка на наличие headers
		if (!request || !request.headers) {
			return undefined;
		}

		// Проверяем разные варианты регистра заголовка
		const authHeader =
			request.headers.authorization ||
			request.headers.Authorization ||
			request.headers['authorization'] ||
			request.headers['Authorization'];

		if (!authHeader || authHeader.trim() === '') {
			return undefined;
		}

		const [type, token] = authHeader.split(' ');
		if (!token || token.trim() === '') {
			return undefined;
		}
		return type === 'Bearer' ? token : undefined;
	}

	/**
	 * Авторизация для WebSocket подключений (используется в onConnect)
	 * @param headers - Заголовки из connectionParams
	 * @returns Объект с req, содержащий account и user, или null если авторизация не удалась
	 */
	@CreateRequestContext()
	async authenticateWebSocket(headers: Record<string, string>): Promise<{
		req: { headers: Record<string, string>; account?: any; user?: any; role?: Role };
	} | null> {
		try {
			const req = { headers };

			const token = this.extractTokenFromHeader({ headers });
			const accountId = this.extractAccountIdFromHeader({ headers });

			if (!token) {
				return null;
			}

			// === Проверка токена 1С ===
			if (token === this.ka1cToken) {
				req['1c'] = true;
				req['role'] = Role.ALFAAUTO;
				return { req };
			}

			if (token === this.evgenToken) {
				req['evgen'] = true;
				req['role'] = Role.EVGEN;
				return { req };
			}

			// === Проверка токенов n8n/node ===
			if (token === this.n8nToken || token === this.nodeToken) {
				if (token === this.nodeToken) {
					req['node'] = true;
					req['role'] = Role.NODE;
				} else if (token === this.n8nToken) {
					req['role'] = Role.N8N;
					req['n8n'] = true;
				}

				const accountOrigin = await this.accountRepo.findByIdWithClient(4225);

				if (!accountOrigin) {
					return null;
				}
				req['account'] = accountOrigin;

				const user = await this.em.findOne(UserEntity, { account: accountOrigin.id });
				if (!user) {
					return null;
				}
				req['user'] = user;
				req['componentRightsKeys'] = await this.rightsService.getComponentKeysByUser(user);

				if (accountId) {
					if (!user.active) {
						return null;
					}
					const account = await this.accountRepo.findByIdWithClient(Number(accountId));

					if (!account) {
						return null;
					}
					req['accountOrigin'] = accountOrigin;
					req['account'] = account;
				}

				return { req };
			}

			// === Проверка старого токена (TokenEntity) ===
			const oldToken = await this.em.findOne(
				TokenEntity,
				{ access: token },
				{ populate: ['customer'] },
			);
			if (oldToken) {
				let account = await this.accountRepo.findByIdWithClient(oldToken.customer.id);
				const customerHeader = headers['customer'] ?? headers['Customer'];
				const requestedAccountId = accountId ?? customerHeader;
				if (requestedAccountId) {
					const customerAccount = await this.accountRepo.findByIdWithClient(
						Number(requestedAccountId),
					);
					if (!customerAccount) {
						return null;
					}
					req['accountOrigin'] = account;
					account = customerAccount;
				}
				if (!account) {
					return null;
				}
				req['account'] = account;
				const user = await this.em.findOne(UserEntity, { account: account.id });
				if (user) {
					req['user'] = user;
					req['role'] = Role.MANAGER;
					if (user.active === false) {
						return null;
					}
				} else {
					req['role'] = Role.CLIENT;
				}
				req['componentRightsKeys'] = user
					? await this.rightsService.getComponentKeysByUser(user)
					: [];
				return { req };
			}

			// === Проверка JWT токена (новый способ) ===
			const payload = await this.jwtService.verifyAsync(token, {
				secret: this.jwtConfig.secret,
			});

			const accountOrigin = await this.accountRepo.findByIdWithClient(payload.id);

			if (!accountOrigin) {
				return null;
			}

			req['account'] = accountOrigin;

			const user = await this.em.findOne(UserEntity, { account: accountOrigin.id });
			if (user) {
				req['user'] = user;
				req['role'] = Role.MANAGER;
			} else {
				req['role'] = Role.CLIENT;
			}
			req['componentRightsKeys'] = user
				? await this.rightsService.getComponentKeysByUser(user)
				: [];

			if (accountId && user) {
				if (!user.active) {
					return null;
				}
				const account = await this.accountRepo.findByIdWithClient(Number(accountId));

				if (!account) {
					return null;
				}
				req['accountOrigin'] = accountOrigin;
				req['account'] = account;
			}

			return { req };
		} catch (error) {
			console.error('[AuthGuard] WebSocket authentication error:', error);
			return null;
		}
	}
}
