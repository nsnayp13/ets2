import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SessionService } from '@ets/service';
import { JwtConfig } from '../jwt/jwt.config';
import { JwtPayloadType } from '../jwt/jwt.type';

@Injectable()
export class SessionGuard implements CanActivate {
	constructor(
		private readonly jwtService: JwtService,
		private readonly sessionService: SessionService,
		private readonly jwtConfig: JwtConfig,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest();
		const token = this.extractTokenFromHeader(request);

		if (!token) {
			throw new UnauthorizedException('Token not found');
		}

		try {
			// Верифицируем и декодируем токен
			const payload = (await this.jwtService.verifyAsync(token, {
				secret: this.jwtConfig.secret,
			})) as JwtPayloadType;

			// Проверяем наличие sessionId и issuedAt
			if (!payload.sessionId || !payload.issuedAt) {
				throw new UnauthorizedException('Invalid token payload');
			}

			// Проверяем валидность сессии
			const isValid = await this.sessionService.sessionIsValid(
				payload.sessionId,
				payload.issuedAt,
			);

			if (!isValid) {
				throw new UnauthorizedException('Session is invalid or expired');
			}

			// Сохраняем payload в request для использования в контроллере
			request['tokenPayload'] = payload;

			return true;
		} catch (error) {
			if (error instanceof UnauthorizedException) {
				throw error;
			}
			throw new UnauthorizedException('Invalid or expired token');
		}
	}

	private extractTokenFromHeader(request: {
		headers: Record<string, string>;
	}): string | undefined {
		const authHeader = request.headers.authorization;
		if (!authHeader) return undefined;

		const [type, token] = authHeader.split(' ');
		return type === 'Bearer' ? token : undefined;
	}
}
