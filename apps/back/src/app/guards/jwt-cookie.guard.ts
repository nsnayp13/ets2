import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SessionService } from '@ets/service';
import { JwtConfig } from '../jwt/jwt.config';
import { JwtPayloadType } from '../jwt/jwt.type';

@Injectable()
export class JwtCookieGuard implements CanActivate {
	constructor(
		private readonly jwtService: JwtService,
		private readonly sessionService: SessionService,
		private readonly jwtConfig: JwtConfig,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest();
		const token = this.extractTokenFromCookie(request);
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
			request.user = payload;

			return true;
		} catch (error) {
			if (error instanceof UnauthorizedException) {
				throw error;
			}
			throw new UnauthorizedException('Invalid or expired token');
		}
	}

	private extractTokenFromCookie(request: any): string | undefined {
		// Пробуем разные способы извлечения cookie
		if (request.cookies && request.cookies.refresh_token) {
			return request.cookies.refresh_token;
		}

		// Если cookies не парсятся автоматически, извлекаем из заголовка Cookie
		const cookieHeader = request.headers?.cookie;
		if (cookieHeader) {
			const cookies = this.parseCookieHeader(cookieHeader);
			return cookies.refresh_token;
		}

		return undefined;
	}

	private parseCookieHeader(cookieHeader: string): Record<string, string> {
		const cookies: Record<string, string> = {};
		cookieHeader.split(';').forEach(cookie => {
			const [name, ...rest] = cookie.trim().split('=');
			if (name && rest.length > 0) {
				cookies[name] = rest.join('=');
			}
		});
		return cookies;
	}
}
