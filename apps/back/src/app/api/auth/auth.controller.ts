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
import { AuthService } from '../../jwt/auth.service';
import { JwtPayload } from '../../jwt/jwt-payload.decorator';
import { JwtPayloadType } from '../../jwt/jwt.type';
import { JwtService } from '../../jwt/jwt.service';
import { SessionGuard } from '../../guards/session.guard';
import {
	AuthSwagger,
	SignInDto,
	SignUpDto,
	RequestPasswordChangeDto,
	ConfirmPasswordChangeDto,
} from './swagger/auth.swagger';

@AuthSwagger.controller()
@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly jwtService: JwtService,
	) {}

	@AuthSwagger.signin()
	@Post('signin')
	@HttpCode(HttpStatus.OK)
	async signin(@Body() body: SignInDto, @Headers() headers: Record<string, string>, @Res() res) {
		const deviceName = headers['user-agent'] || null;
		const ip = headers['x-forwarded-for'] || headers['x-real-ip'] || null;

		const tokens = await this.authService.signin(body, deviceName, ip);

		res.cookie('refreshToken', tokens.refreshToken, { httpOnly: true, secure: true });

		return { accessToken: tokens.accessToken };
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
	@UseGuards(SessionGuard)
	@Post('refresh_token')
	async refresh(@JwtPayload() payload: JwtPayloadType, @Res() res) {
		const tokens = await this.jwtService.refreshPair(payload);

		res.cookie('refreshToken', tokens.refreshToken, { httpOnly: true, secure: true });

		return { accessToken: tokens.accessToken };
	}

	@AuthSwagger.logout()
	@UseGuards(SessionGuard)
	@Post('logout')
	@HttpCode(HttpStatus.OK)
	async logout(@JwtPayload() payload: JwtPayloadType): Promise<void> {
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
