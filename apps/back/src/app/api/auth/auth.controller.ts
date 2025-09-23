import {
	Body,
	Controller,
	HttpStatus,
	Post,
	Res,
	UnauthorizedException,
	UseGuards,
	Get,
	Headers,
} from '@nestjs/common';

import { AuthService } from '../../jwt/auth.service';
import { JwtPayload } from '../../jwt/jwt-payload.decorator';
import { JwtToken } from '../../jwt/jwt-token.decorator';
import { JwtPayloadType } from '../../jwt/jwt.type';
import { JwtService } from '../../jwt/jwt.service';
import { AuthGuard } from '../../guards/auth.guard';
import { AuthSwagger, SignUpDto } from './swagger/auth.swagger';

@AuthSwagger.controller()
@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly jwtService: JwtService,
	) {}

	@AuthSwagger.signin()
	@Post('signin')
	async signin(@Body() body, @Res() res) {
		const tokens = await this.authService.signin(body.email, body.password);
		//await this.authService.setCookie(res, jwt);
		res.status(HttpStatus.OK).json({ ...tokens });
	}

	@AuthSwagger.signup()
	@Post('signup')
	async signup(@Body() body: SignUpDto, @Res() res) {
		const tokens = await this.authService.signup(
			body.email.trim(),
			body.password,
			body.phone,
			body.departmentId,
		);
		//await this.authService.setCookie(res, jwt);
		res.status(HttpStatus.OK).json({ ...tokens });
	}

	@AuthSwagger.refreshToken()
	@UseGuards(AuthGuard)
	@Post('refresh_token')
	async refresh(@JwtPayload() payload: JwtPayloadType, @JwtToken() token: string) {
		const refreshToken = await this.jwtService.find(token);
		if (!refreshToken) {
			throw new UnauthorizedException({ description: `Токен не существует` });
		}
		const accessToken = this.jwtService.jwtAccessCreate(payload);
		return { accessToken };
	}

	@AuthSwagger.testHeaders()
	@Get('test-headers')
	async testHeaders(@Headers() headers: Record<string, string>) {
		console.log('All headers:', headers);
		console.log('Account-Id header:', headers['Account-Id']);
		console.log('account-id header:', headers['account-id']);
		console.log('ACCOUNT-ID header:', headers['ACCOUNT-ID']);

		return {
			message: 'Headers logged to console',
			accountId: headers['Account-Id'] || headers['account-id'] || headers['ACCOUNT-ID'],
			allHeaders: headers,
		};
	}
}
