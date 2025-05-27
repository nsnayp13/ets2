// import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
// import { JwtService } from '@nestjs/jwt';
//
// import { Request } from 'express';
// import { JWT_SECRET } from '../const/jwt.secret';
//
// @Injectable()
// export class AuthGuard implements CanActivate {
// 	private readonly ka1cToken = '1c=d@enu324d32yhr73rg23r673gufbHHGjwad-34902-!123';
//
// 	constructor(private jwtService: JwtService) {}
//
// 	async canActivate(context: ExecutionContext): Promise<boolean> {
// 		const request = context.switchToHttp().getRequest();
// 		const token = this.extractTokenFromHeader(request);
// 		if (!token) {
// 			throw new UnauthorizedException();
// 		}
//
// 		if (token === this.ka1cToken) {
// 			request['1c'] = true;
// 			return true;
// 		}
//
// 		try {
// 			const payload = await this.jwtService.verifyAsync(token, {
// 				secret: JWT_SECRET,
// 			});
// 			request['user'] = payload;
// 		} catch {
// 			throw new UnauthorizedException();
// 		}
// 		return true;
// 	}
//
// 	private extractTokenFromHeader(request: Request): string | undefined {
// 		const [type, token] = request.headers.authorization?.split(' ') ?? [];
// 		return type === 'Bearer' ? token : undefined;
// 	}
// }

import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JWT_SECRET } from '../const/jwt.secret';

@Injectable()
export class AuthGuard implements CanActivate {
	private readonly ka1cToken = '1c=d@enu324d32yhr73rg23r673gufbHHGjwad-34902-!123';

	constructor(private jwtService: JwtService) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		// Получаем контекст GraphQL
		const gqlContext = GqlExecutionContext.create(context);
		const { req } = gqlContext.getContext(); // Извлекаем объект запроса

		const token = this.extractTokenFromHeader(req);
		if (!token) {
			throw new UnauthorizedException();
		}

		if (token === this.ka1cToken) {
			req['1c'] = true;
			return true;
		}

		try {
			const payload: { email: string; id: number } = await this.jwtService.verifyAsync(
				token,
				{
					secret: JWT_SECRET,
				},
			);
			req['user'] = payload;
		} catch {
			throw new UnauthorizedException();
		}
		return true;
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
