import {
	Body,
	Controller,
	HttpStatus,
	Post,
	Res,
	UseGuards,
	Get,
	Headers,
	HttpCode,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from '../../jwt/auth.service';
import { extractRealIp } from '../../utils/ip.utils';
import { JwtPayload } from '../../jwt/jwt-payload.decorator';
import { JwtPayloadType } from '../../jwt/jwt.type';
import { JwtCookieGuard } from '../../guards/jwt-cookie.guard';
import {
	AuthSwagger,
	SignInDto,
	SignUpDto,
	RequestPasswordChangeDto,
	ConfirmPasswordChangeDto,
} from './swagger/auth.swagger';

@AuthSwagger.controller()
@UseGuards(ThrottlerGuard)
@Throttle({ strict: {} })
@Controller('auth')
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	@AuthSwagger.signin()
	@Post('signin')
	@HttpCode(HttpStatus.CREATED)
	async signin(@Body() body: SignInDto, @Headers() headers: Record<string, string>, @Res() res) {
		const deviceName = headers['user-agent'] || null;
		const ip = extractRealIp(headers);

		const tokens = await this.authService.signin(body, deviceName, ip);

		res.cookie('refresh_token', tokens.refreshToken, {
			httpOnly: true,
			secure: true,
			sameSite: 'none', // ✅ Позволяет cookies на разных доменах
			// domain: '.etsgroup.ru', // ✅ Раскомментировать для поддоменов
		});

		return res.json({ accessToken: tokens.accessToken });
	}

	@AuthSwagger.signup()
	@Post('signup')
	@HttpCode(HttpStatus.CREATED)
	async signup(@Body() body: SignUpDto): Promise<void> {
		await this.authService.signup(body);
		return;
	}

	@AuthSwagger.requestPasswordChange()
	@Post('request-password-change')
	@HttpCode(HttpStatus.OK)
	async requestPasswordChange(@Body() body: RequestPasswordChangeDto): Promise<void> {
		await this.authService.requestPasswordChange(body.email);
		return;
	}

	@AuthSwagger.confirmPasswordChange()
	@Post('confirm-password-change')
	@HttpCode(HttpStatus.OK)
	async confirmPasswordChange(@Body() body: ConfirmPasswordChangeDto): Promise<void> {
		await this.authService.confirmPasswordChange(body.email, body.code);
		return;
	}

	@AuthSwagger.refreshToken()
	@UseGuards(JwtCookieGuard)
	@Post('refresh_token')
	@HttpCode(HttpStatus.OK)
	async refresh(@JwtPayload() payload: JwtPayloadType, @Res() res) {
		const tokens = await this.authService.extendSession(payload);

		res.cookie('refresh_token', tokens.refreshToken, {
			httpOnly: true,
			secure: true,
			sameSite: 'none', // ✅ Позволяет cookies на разных доменах
			// domain: '.etsgroup.ru', // ✅ Раскомментировать для поддоменов
		});

		return { accessToken: tokens.accessToken };
	}

	@AuthSwagger.logout()
	@UseGuards(JwtCookieGuard)
	@Post('logout')
	@HttpCode(HttpStatus.OK)
	async logout(@JwtPayload() payload: JwtPayloadType): Promise<void> {
		console.warn('payload logout', payload);
		await this.authService.logout(payload.sessionId);
		return;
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
