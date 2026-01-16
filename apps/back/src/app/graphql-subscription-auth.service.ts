import { Injectable, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { AuthGuard } from './guards/auth.guard';

export interface WebSocketConnectionParams {
	Authorization?: string;
	'Account-Id'?: string;
	[key: string]: unknown;
}

export interface AuthenticatedContext extends Record<string, unknown> {
	req: {
		headers: Record<string, string>;
		account?: {
			id: number;
			[key: string]: unknown;
		};
		user?: {
			id: number;
			[key: string]: unknown;
		};
		role?: string;
	};
}

/**
 * Сервис для авторизации WebSocket подключений в GraphQL подписках
 * Инкапсулирует логику проверки токена и создания контекста
 */
@Injectable()
export class GraphQLSubscriptionAuthService {
	private readonly logger = new Logger(GraphQLSubscriptionAuthService.name);

	constructor(private readonly moduleRef: ModuleRef) {}

	/**
	 * Авторизует WebSocket подключение на основе connectionParams
	 * @param connectionParams - Параметры подключения из WebSocket
	 * @returns Контекст с авторизованным пользователем
	 * @throws Error если авторизация не удалась
	 */
	async authenticateConnection(
		connectionParams: WebSocketConnectionParams | undefined,
	): Promise<Record<string, unknown>> {
		this.logger.debug('Authenticating WebSocket connection', {
			hasConnectionParams: !!connectionParams,
			hasAuthorization: !!connectionParams?.Authorization,
		});

		// Проверяем наличие токена
		if (!connectionParams?.Authorization) {
			this.logger.warn('Connection rejected: no authorization token');
			throw new Error('Unauthorized: Bearer token required');
		}

		// Подготавливаем headers из connectionParams
		const headers: Record<string, string> = {
			authorization: connectionParams.Authorization,
		};

		if (connectionParams['Account-Id']) {
			headers['account-id'] = connectionParams['Account-Id'];
		}

		// Получаем AuthGuard из родительского модуля (AppModule)
		const authGuard = this.moduleRef.get(AuthGuard, { strict: false });
		if (!authGuard) {
			this.logger.error('AuthGuard not found in module context');
			throw new Error('Internal server error: AuthGuard not available');
		}

		// Выполняем авторизацию через AuthGuard
		const authResult = await authGuard.authenticateWebSocket(headers);

		if (!authResult || !authResult.req.account) {
			this.logger.warn('Connection rejected: authentication failed');
			throw new Error('Unauthorized: invalid token or account not found');
		}

		this.logger.log('Connection authorized', {
			accountId: authResult.req.account.id,
			userId: authResult.req.user?.id,
			role: authResult.req.role,
		});

		return authResult as Record<string, unknown>;
	}
}
